import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { textbookIndexId, imageUrl } = await req.json();

    console.log('Processing textbook index:', { textbookIndexId, imageUrl });

    // Update status to processing
    const { error: statusError } = await supabase
      .from('textbook_indices')
      .update({ processing_status: 'processing' })
      .eq('id', textbookIndexId);

    if (statusError) {
      console.error('Error updating status:', statusError);
      throw statusError;
    }

    // Extract file path from URL and create signed URL
    const imagePath = imageUrl.split('/').slice(-2).join('/');
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('textbook-indices')
      .createSignedUrl(imagePath, 3600); // Valid for 1 hour

    if (signedUrlError || !signedUrlData) {
      console.error('Error creating signed URL:', signedUrlError);
      throw new Error('Failed to generate signed URL for image');
    }

    const accessibleImageUrl = signedUrlData.signedUrl;
    console.log('Using signed URL for image extraction');

    // Call Lovable AI with vision using improved retry logic
    let aiResponse;
    let attempts = 0;
    const maxAttempts = 4;
    const retryDelays = [2000, 5000, 10000, 15000]; // Exponential backoff in ms

    while (attempts < maxAttempts) {
      attempts++;
      console.log(`Extraction attempt ${attempts} of ${maxAttempts}`);

      try {
        aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${lovableApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash', // Using faster, more cost-effective model
            messages: [
              {
                role: 'system',
                content: `Extract textbook table of contents as JSON. Return ONLY valid JSON (no markdown):
{
  "book_title": "title",
  "publisher": "publisher or empty string",
  "chapters": [
    {
      "chapter_number": "1",
      "title": "Chapter Title",
      "topics": ["Topic 1", "Topic 2"],
      "page_number": 15
    }
  ]
}
Extract ALL visible chapters and topics.`
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: 'Extract all chapters and topics from this textbook index:'
                  },
                  {
                    type: 'image_url',
                    image_url: {
                      url: accessibleImageUrl
                    }
                  }
                ]
              }
            ],
            temperature: 0.1
          })
        });

        // Check for rate limiting or payment errors
        if (aiResponse.status === 429) {
          console.log(`Rate limit hit on attempt ${attempts}`);
          if (attempts < maxAttempts) {
            const delay = retryDelays[attempts - 1];
            console.log(`Waiting ${delay / 1000} seconds before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          
          await supabase
            .from('textbook_indices')
            .update({ 
              processing_status: 'failed',
              error_message: 'Rate limit exceeded. Please try again in a few minutes.'
            })
            .eq('id', textbookIndexId);

          return new Response(JSON.stringify({ 
            error: 'Too many requests. Please wait a few minutes and try again.' 
          }), {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        if (aiResponse.status === 402) {
          console.log('Payment required error');
          
          await supabase
            .from('textbook_indices')
            .update({ 
              processing_status: 'failed',
              error_message: 'Service temporarily unavailable. Please contact support.'
            })
            .eq('id', textbookIndexId);

          return new Response(JSON.stringify({ 
            error: 'AI service temporarily unavailable. Please contact support.' 
          }), {
            status: 402,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        if (aiResponse.ok) {
          console.log(`Successfully extracted data on attempt ${attempts}`);
          break;
        }

        // For other errors, retry with backoff
        console.log(`Attempt ${attempts} failed with status ${aiResponse.status}`);
        if (attempts < maxAttempts) {
          const delay = retryDelays[attempts - 1];
          console.log(`Retrying in ${delay / 1000} seconds...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      } catch (fetchError) {
        console.error(`Fetch error on attempt ${attempts}:`, fetchError);
        if (attempts < maxAttempts) {
          const delay = retryDelays[attempts - 1];
          console.log(`Network error, retrying in ${delay / 1000} seconds...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    if (!aiResponse || !aiResponse.ok) {
      const errorText = aiResponse ? await aiResponse.text() : 'No response received';
      console.error('AI Vision error after all attempts:', errorText);
      
      await supabase
        .from('textbook_indices')
        .update({ 
          processing_status: 'failed',
          error_message: 'Extraction failed after multiple attempts. Please try with a clearer image or enter chapters manually.'
        })
        .eq('id', textbookIndexId);

      return new Response(JSON.stringify({ 
        error: `Extraction failed after ${maxAttempts} attempts. Please try with a clearer, high-contrast image.` 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const aiResult = await aiResponse.json();
    let content = aiResult.choices[0].message.content;
    
    // Strip markdown code fences if present
    content = content.trim();
    if (content.startsWith('```')) {
      // Remove opening fence (```json or ```JSON or just ```)
      content = content.replace(/^```(?:json|JSON)?\s*\n/, '');
      // Remove closing fence
      content = content.replace(/\n```\s*$/, '');
      content = content.trim();
    }
    
    let extracted;
    try {
      extracted = JSON.parse(content);
    } catch (e) {
      console.error('Failed to parse AI response:', content);
      throw new Error('Invalid AI response format');
    }

    console.log('Extracted data:', extracted);

    // Update textbook index with extracted data
    const { error: updateError } = await supabase
      .from('textbook_indices')
      .update({
        book_title: extracted.book_title,
        publisher: extracted.publisher,
        extracted_chapters: extracted.chapters,
        processing_status: 'completed'
      })
      .eq('id', textbookIndexId);

    if (updateError) throw updateError;

    // Trigger automatic matching to reference textbooks
    // Get student profile to know curriculum type, grade, etc.
    const { data: textbookData } = await supabase
      .from('textbook_indices')
      .select('student_id, subject, grade_level')
      .eq('id', textbookIndexId)
      .single();

    if (textbookData) {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('curriculum_type, state, education_level')
        .eq('id', textbookData.student_id)
        .single();

      if (profileData && profileData.curriculum_type) {
        // Trigger matching in background (fire and forget)
        console.log('[extract-book-index] Triggering automatic reference matching...');
        
        supabase.functions.invoke('match-textbook-to-reference', {
          body: {
            textbookIndexId,
            curriculumType: profileData.curriculum_type,
            gradeLevel: textbookData.grade_level || '10',
            subject: textbookData.subject,
            state: profileData.state || null
          }
        }).then(matchResult => {
          if (matchResult.data?.matches && matchResult.data.matches.length > 0) {
            const topMatch = matchResult.data.matches[0];
            console.log(`[extract-book-index] Found ${matchResult.data.matches.length} potential matches, top match: "${topMatch.book_title}" (${topMatch.confidence_score}%)`);
            
            // If high confidence match (>70%), automatically map chapters
            if (topMatch.confidence_score >= 70) {
              console.log('[extract-book-index] High confidence match, triggering chapter mapping...');
              supabase.functions.invoke('map-chapters-to-reference', {
                body: {
                  textbookIndexId,
                  referenceTextbookId: topMatch.reference_id
                }
              }).then(mapResult => {
                console.log('[extract-book-index] Chapter mapping completed:', mapResult.data);
              }).catch(mapError => {
                console.error('[extract-book-index] Chapter mapping failed:', mapError);
              });
            }
          } else {
            console.log('[extract-book-index] No matching reference textbooks found');
          }
        }).catch(matchError => {
          console.error('[extract-book-index] Matching failed:', matchError);
        });
      }
    }

    return new Response(JSON.stringify({ 
      success: true,
      extracted 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error in extract-book-index:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});