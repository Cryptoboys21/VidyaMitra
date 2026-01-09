import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    console.log('Extracting topics from', imageUrls.length, 'images for', subject, gradeLevel);

    // Try Lovable AI first
    const lovableAiUrl = Deno.env.get('LOVABLE_AI_URL') || 'https://ai.lovable.dev/api/v2/chat';
    
    // Build chapter context for better extraction
    let chapterContext = '';
    if (existingChapters && Array.isArray(existingChapters)) {
      chapterContext = existingChapters.map((ch: any, i: number) => {
        const title = typeof ch === 'string' ? ch : ch.title || ch.name || `Chapter ${i + 1}`;
        return `Chapter ${i + 1}: ${title}`;
      }).join('\n');
    }

    const systemPrompt = `You are an expert at analyzing educational content images and extracting detailed topic information.

Your task is to analyze images of topic lists, syllabi, or detailed content pages from textbooks and extract structured topic information.

Subject: ${subject}
Grade Level: ${gradeLevel}
Curriculum: ${curriculumType}

${chapterContext ? `Existing Chapters:\n${chapterContext}` : ''}

Extract topics with the following structure for each:
- chapter_index: Match to the closest existing chapter (0-indexed), or infer from context
- topic_name: The main topic title
- sub_topics: Array of sub-topics or key points under this topic
- difficulty_level: easy, medium, or hard based on complexity
- estimated_hours: Estimated study time in hours (1-5)
- page_number: If visible in the image

Return ONLY valid JSON in this format:
{
  "topics": [
    {
      "chapter_index": 0,
      "topic_name": "Topic Name",
      "sub_topics": ["Subtopic 1", "Subtopic 2"],
      "difficulty_level": "medium",
      "estimated_hours": 1,
      "page_number": null
    }
  ],
  "extraction_confidence": 0.85,
  "notes": "Any relevant notes about the extraction"
}`;

    const imageContents = imageUrls.map((url: string) => ({
      type: 'image_url',
      image_url: { url }
    }));

    try {
      const aiResponse = await fetch(lovableAiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            { 
              role: 'user', 
              content: [
                { type: 'text', text: 'Please analyze these images and extract all topics with their details. Match topics to the existing chapters when possible.' },
                ...imageContents
              ]
            }
          ],
          temperature: 0.3,
          max_tokens: 4000
        })
      });

      if (aiResponse.ok) {
        const result = await aiResponse.json();
        const content = result.choices?.[0]?.message?.content;
        
        if (content) {
          // Extract JSON from response
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            console.log('Extracted', parsed.topics?.length || 0, 'topics');
            
            return new Response(JSON.stringify({
              success: true,
              topics: parsed.topics || [],
              confidence: parsed.extraction_confidence || 0.7,
              notes: parsed.notes || ''
            }), {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
          }
        }
      }
    } catch (aiError) {
      console.error('Lovable AI error:', aiError);
    }

    // Fallback: Return empty with message
    return new Response(JSON.stringify({
      success: true,
      topics: [],
      confidence: 0,
      notes: 'Could not extract topics from images. Please try manual entry.'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error extracting topics:', errorMessage);
    
    return new Response(JSON.stringify({ 
      error: errorMessage,
      success: false
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
