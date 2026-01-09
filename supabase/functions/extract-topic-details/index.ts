import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Convert ArrayBuffer to base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Extract file path from signed URL
function extractFilePath(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const pathMatch = urlObj.pathname.match(/\/object\/sign\/[^/]+\/(.+)/);
    if (pathMatch) {
      return decodeURIComponent(pathMatch[1].split('?')[0]);
    }
    const storageMatch = urlObj.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/[^/]+\/(.+)/);
    if (storageMatch) {
      return decodeURIComponent(storageMatch[1].split('?')[0]);
    }
    return null;
  } catch {
    return null;
  }
}

// Get content type from file extension
function getContentType(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase();
  const types: Record<string, string> = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'webp': 'image/webp',
  };
  return types[ext || ''] || 'image/jpeg';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Create Supabase client with service role for storage access
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify admin authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    const supabaseClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      throw new Error('Authentication failed');
    }

    // Check admin role
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError || !roleData) {
      throw new Error('Admin access required');
    }

    const { 
      imageUrls, 
      referenceTextbookId,
      subject, 
      gradeLevel, 
      curriculumType,
      existingChapters
    } = await req.json();

    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      throw new Error('At least one image URL is required');
    }

    console.log('Processing', imageUrls.length, 'topic images for', subject, gradeLevel);

    // Download images and convert to base64 data URLs
    const imageDataUrls: string[] = [];
    
    for (const imageUrl of imageUrls) {
      try {
        const filePath = extractFilePath(imageUrl);
        if (!filePath) {
          console.error('Could not extract file path from URL:', imageUrl);
          continue;
        }

        console.log('Downloading image from path:', filePath);

        const { data: fileData, error: downloadError } = await supabaseAdmin.storage
          .from('textbook-indices')
          .download(filePath);

        if (downloadError || !fileData) {
          console.error('Failed to download image:', downloadError);
          continue;
        }

        const arrayBuffer = await fileData.arrayBuffer();
        const base64 = arrayBufferToBase64(arrayBuffer);
        const contentType = getContentType(filePath);
        const dataUrl = `data:${contentType};base64,${base64}`;
        
        imageDataUrls.push(dataUrl);
        console.log('Successfully converted image to base64');
      } catch (imgError) {
        console.error('Error processing image:', imgError);
      }
    }

    if (imageDataUrls.length === 0) {
      throw new Error('Failed to process any images');
    }

    // Build chapter context for better extraction
    let chapterContext = '';
    if (existingChapters && Array.isArray(existingChapters)) {
      chapterContext = existingChapters.map((ch: any, i: number) => {
        const title = typeof ch === 'string' ? ch : ch.title || ch.name || `Chapter ${i + 1}`;
        return `Chapter ${i}: ${title}`;
      }).join('\n');
    }

    const systemPrompt = `You are an expert at analyzing educational content images and extracting detailed topic information from textbook pages.

Your task is to analyze images showing topic lists, syllabi, chapter contents, or detailed content pages and extract structured topic information.

Subject: ${subject}
Grade Level: ${gradeLevel}
Curriculum: ${curriculumType}

${chapterContext ? `EXISTING CHAPTERS (match topics to these using 0-based index):\n${chapterContext}\n` : ''}

CRITICAL INSTRUCTIONS:
1. Carefully read ALL text in the images
2. Extract EVERY topic you can identify
3. Match each topic to the most appropriate chapter based on title/content similarity
4. If a topic clearly belongs under a chapter heading in the image, use that chapter's index
5. Include page numbers if visible in the image

For each topic, extract:
- chapter_index: 0-based index matching the existing chapters above
- topic_name: The main topic title (be specific)
- sub_topics: Array of sub-topics, key points, or concepts under this topic
- difficulty_level: "easy", "medium", or "hard" based on complexity
- estimated_hours: Estimated study time (1-5 hours)
- page_number: Page number if visible, otherwise null

Return ONLY valid JSON in this exact format:
{
  "topics": [
    {
      "chapter_index": 0,
      "topic_name": "Topic Name Here",
      "sub_topics": ["Subtopic 1", "Subtopic 2", "Subtopic 3"],
      "difficulty_level": "medium",
      "estimated_hours": 2,
      "page_number": null
    }
  ],
  "extraction_confidence": 0.85,
  "notes": "Any relevant observations about the extraction"
}`;

    // Build image content for the AI request
    const imageContents = imageDataUrls.map((dataUrl) => ({
      type: 'image_url',
      image_url: { url: dataUrl }
    }));

    console.log('Calling Lovable AI Gateway with', imageDataUrls.length, 'images');

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { 
            role: 'user', 
            content: [
              { type: 'text', text: 'Please analyze these images and extract ALL topics with their details. Match each topic to the most appropriate chapter from the existing chapters list. Be thorough - extract every topic visible in the images.' },
              ...imageContents
            ]
          }
        ],
        temperature: 0.2,
        max_tokens: 8000
      })
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI Gateway error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          success: false 
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'AI credits required. Please add funds to continue.',
          success: false 
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      
      throw new Error(`AI Gateway error: ${aiResponse.status}`);
    }

    const result = await aiResponse.json();
    const content = result.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in AI response');
    }

    console.log('AI Response received, parsing...');

    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not extract JSON from AI response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const topics = parsed.topics || [];

    console.log('Successfully extracted', topics.length, 'topics');

    return new Response(JSON.stringify({
      success: true,
      topics: topics,
      confidence: parsed.extraction_confidence || 0.8,
      notes: parsed.notes || `Extracted ${topics.length} topics from ${imageDataUrls.length} images`
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error extracting topics:', errorMessage);
    
    return new Response(JSON.stringify({ 
      error: errorMessage,
      success: false,
      topics: []
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
