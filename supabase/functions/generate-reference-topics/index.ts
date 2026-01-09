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
    const { subject, gradeLevel, curriculumType, chapterTitle, chapterIndex } = await req.json();

    if (!subject || !chapterTitle) {
      return new Response(
        JSON.stringify({ error: 'subject and chapterTitle are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Generating topics for ${subject} - ${chapterTitle}`);

    const prompt = `You are an expert curriculum designer for Indian education system.

For a ${gradeLevel || 'school'} level ${subject} textbook (${curriculumType || 'CBSE'} curriculum), 
Chapter ${(chapterIndex || 0) + 1}: "${chapterTitle}"

Generate a comprehensive list of topics that should be covered in this chapter.
For each topic, provide:
1. Topic name (clear, concise)
2. Sub-topics (specific concepts within this topic)
3. Learning objectives (what students should learn)
4. Difficulty level (easy, medium, hard, advanced)
5. Estimated hours to learn

IMPORTANT: Generate realistic, curriculum-aligned topics based on actual ${curriculumType || 'CBSE'} syllabus.

Return ONLY a valid JSON array with this structure:
[
  {
    "topic_name": "Introduction to Sets",
    "sub_topics": ["Definition of Sets", "Representation of Sets", "Types of Sets"],
    "learning_objectives": ["Understand what a set is", "Learn different notations"],
    "difficulty_level": "easy",
    "estimated_hours": 1.5
  }
]

Generate 4-8 topics that comprehensively cover the chapter. No explanation, just JSON array.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') || '',
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 2000,
        messages: [
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      // Fallback: Use Lovable AI
      console.log('Falling back to Lovable AI');
      
      const lovableResponse = await fetch('https://lovable.dev/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY') || ''}`
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (!lovableResponse.ok) {
        // Return default topics structure
        console.log('Generating default topic structure');
        return new Response(
          JSON.stringify({
            topics: [
              {
                topic_name: `Introduction to ${chapterTitle}`,
                sub_topics: ['Basic Concepts', 'Key Definitions', 'Overview'],
                learning_objectives: [`Understand the fundamentals of ${chapterTitle}`],
                difficulty_level: 'easy',
                estimated_hours: 1
              },
              {
                topic_name: `Core Concepts of ${chapterTitle}`,
                sub_topics: ['Main Principles', 'Important Formulas', 'Key Terms'],
                learning_objectives: [`Master the core concepts of ${chapterTitle}`],
                difficulty_level: 'medium',
                estimated_hours: 2
              },
              {
                topic_name: `Applications of ${chapterTitle}`,
                sub_topics: ['Practical Examples', 'Problem Solving', 'Real-world Usage'],
                learning_objectives: [`Apply ${chapterTitle} concepts to problems`],
                difficulty_level: 'medium',
                estimated_hours: 2
              },
              {
                topic_name: `Advanced ${chapterTitle}`,
                sub_topics: ['Complex Problems', 'Edge Cases', 'Extended Concepts'],
                learning_objectives: [`Handle advanced ${chapterTitle} scenarios`],
                difficulty_level: 'hard',
                estimated_hours: 1.5
              }
            ],
            generated: true,
            source: 'default'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const lovableData = await lovableResponse.json();
      const content = lovableData.choices?.[0]?.message?.content || '';
      const topics = parseTopicsFromContent(content);
      
      return new Response(
        JSON.stringify({ topics, generated: true, source: 'lovable' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    const content = data.content?.[0]?.text || '';
    const topics = parseTopicsFromContent(content);

    return new Response(
      JSON.stringify({ topics, generated: true, source: 'anthropic' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error generating topics:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage, topics: [] }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function parseTopicsFromContent(content: string): any[] {
  try {
    // Try to extract JSON from content
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return [];
  } catch (e) {
    console.error('Failed to parse topics:', e);
    return [];
  }
}
