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
    await supabase
      .from('textbook_indices')
      .update({ processing_status: 'processing' })
      .eq('id', textbookIndexId);

    // Call Lovable AI with vision to extract chapters
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-pro',
        messages: [
          {
            role: 'system',
            content: `You are an expert at extracting structured data from textbook table of contents images. 
Extract all chapters/topics with their details in JSON format.

Return ONLY valid JSON (no markdown, no explanation) in this exact format:
{
  "book_title": "extracted title",
  "publisher": "extracted publisher if visible",
  "chapters": [
    {
      "chapter_number": "1",
      "title": "Chapter Title",
      "topics": ["Topic 1", "Topic 2"],
      "page_number": 15
    }
  ]
}

Be thorough - extract ALL chapters and topics visible in the image.`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract all chapters and topics from this textbook index page:'
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageUrl
                }
              }
            ]
          }
        ],
        temperature: 0.1
      })
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      
      await supabase
        .from('textbook_indices')
        .update({ 
          processing_status: 'failed',
          error_message: 'AI extraction failed'
        })
        .eq('id', textbookIndexId);

      return new Response(JSON.stringify({ error: 'AI extraction failed' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const aiResult = await aiResponse.json();
    const content = aiResult.choices[0].message.content;
    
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