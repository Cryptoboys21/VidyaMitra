import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';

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

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-learning-timeline');
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          planType: rateLimitResult.planType,
          resetAt: rateLimitResult.resetAt
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { textbookIndexId, examDate } = await req.json();

    console.log('Generating timeline:', { textbookIndexId, examDate });

    // Fetch textbook data
    const { data: textbook, error: fetchError } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('id', textbookIndexId)
      .single();

    if (fetchError || !textbook) {
      throw new Error('Textbook not found');
    }

    console.log('Textbook data:', { 
      id: textbook.id, 
      subject: textbook.subject, 
      hasSubject: !!textbook.subject 
    });

    // Ensure subject exists
    if (!textbook.subject) {
      throw new Error('Textbook subject is missing. Please re-upload the textbook index.');
    }

    const chapters = textbook.extracted_chapters as any[];
    const today = new Date();
    const targetDate = new Date(examDate);
    const daysAvailable = Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysAvailable < 1) {
      throw new Error('Exam date must be in the future');
    }

    // Call AI to generate realistic timeline
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: `You are an expert academic planner. Create a realistic study timeline that distributes chapters evenly.

Return ONLY valid JSON (no markdown, no explanation) in this format:
{
  "chapters": [
    {
      "chapter_number": "1",
      "title": "Chapter Title",
      "topics": ["Topic 1", "Topic 2"],
      "start_date": "2025-11-01",
      "end_date": "2025-11-15",
      "days_allocated": 14,
      "status": "unlocked"
    }
  ]
}

Rules:
- First chapter status is "unlocked", all others are "locked"
- Allocate more days to longer chapters
- Leave buffer time before exam for revision
- Dates must be sequential with no gaps`
          },
          {
            role: 'user',
            content: `Create a study timeline for these chapters:
${JSON.stringify(chapters, null, 2)}

Available days: ${daysAvailable}
Start date: ${today.toISOString().split('T')[0]}
Exam date: ${examDate}

Generate a realistic day-by-day schedule.`
          }
        ],
        temperature: 0.3
      })
    });

    if (!aiResponse.ok) {
      const aiError = handleLovableAIErrors(aiResponse);
      if (aiError) {
        return new Response(
          JSON.stringify({ error: aiError.error }),
          { status: aiError.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error('Failed to generate timeline');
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
    
    let timeline;
    try {
      timeline = JSON.parse(content);
    } catch (e) {
      console.error('Failed to parse AI response:', content);
      throw new Error('Invalid AI response format');
    }

    console.log('Generated timeline:', timeline);

    // Save timeline to database
    const { data: savedTimeline, error: saveError } = await supabase
      .from('learning_timeline')
      .upsert({
        student_id: user.id,
        textbook_index_id: textbookIndexId,
        subject: textbook.subject,
        exam_date: examDate,
        chapters: timeline.chapters,
        current_chapter_index: 0
      }, {
        onConflict: 'student_id,textbook_index_id'
      })
      .select()
      .single();

    if (saveError) throw saveError;

    return new Response(JSON.stringify({ 
      success: true,
      timeline: savedTimeline
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error in generate-learning-timeline:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});