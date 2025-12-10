import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Unauthorized');

    const { subject, examDate, targetGrade } = await req.json();

    console.log('Generating adaptive roadmap:', { subject, examDate, targetGrade, userId: user.id });

    // Fetch student's learning profile
    const { data: profile } = await supabase
      .from('student_learning_profiles')
      .select('*')
      .eq('student_id', user.id)
      .single();

    // Fetch recent learning velocity (last 4 weeks)
    const { data: velocityData } = await supabase
      .from('learning_velocity')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .order('week_start_date', { ascending: false })
      .limit(4);

    // Fetch weak areas from topic_mastery
    const { data: weakAreas } = await supabase
      .from('topic_mastery')
      .select('topic, subject, mastery_score, questions_answered')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .lt('mastery_score', 70)
      .order('mastery_score', { ascending: true })
      .limit(10);

    // Fetch mastered topics
    const { data: masteredTopics } = await supabase
      .from('topic_mastery')
      .select('topic, mastery_score')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .gte('mastery_score', 70);

    // Calculate metrics
    const avgVelocity = velocityData && velocityData.length > 0
      ? velocityData.reduce((sum, v) => sum + (v.velocity_score || 0), 0) / velocityData.length
      : 50;

    const consistencyScore = velocityData && velocityData.length > 0
      ? velocityData.reduce((sum, v) => sum + (v.consistency_score || 0), 0) / velocityData.length
      : 50;

    const learningPace = profile?.learning_pace || 'moderate';
    const difficultyLevel = profile?.current_difficulty_level || 0.5;
    
    const today = new Date();
    const exam = new Date(examDate);
    const daysUntilExam = Math.ceil((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const weeksUntilExam = Math.ceil(daysUntilExam / 7);

    // Prepare context for AI
    const studentContext = {
      learningPace,
      avgVelocity: Math.round(avgVelocity),
      consistencyScore: Math.round(consistencyScore),
      difficultyLevel: Math.round(difficultyLevel * 100),
      weakAreas: weakAreas?.map(w => ({ topic: w.topic, score: w.mastery_score })) || [],
      masteredTopics: masteredTopics?.map(m => m.topic) || [],
      totalMastered: masteredTopics?.length || 0,
      totalWeak: weakAreas?.length || 0,
      daysUntilExam,
      weeksUntilExam,
    };

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const systemPrompt = `You are an expert educational planner creating personalized, adaptive study roadmaps.

STUDENT PROFILE:
- Learning Pace: ${studentContext.learningPace}
- Average Learning Velocity: ${studentContext.avgVelocity}/100
- Consistency Score: ${studentContext.consistencyScore}/100
- Difficulty Comfort Level: ${studentContext.difficultyLevel}%
- Topics Mastered: ${studentContext.totalMastered}
- Weak Areas: ${studentContext.totalWeak}

WEAK AREAS (Need Priority):
${studentContext.weakAreas.map(w => `- ${w.topic}: ${w.score}%`).join('\n') || 'None identified'}

MASTERED TOPICS (For Reference):
${studentContext.masteredTopics.slice(0, 5).join(', ') || 'None yet'}

TIME AVAILABLE:
- Days until exam: ${studentContext.daysUntilExam}
- Weeks until exam: ${studentContext.weeksUntilExam}

INSTRUCTIONS:
1. Create a week-by-week study plan prioritizing weak areas
2. Adjust study intensity based on learning velocity (lower velocity = more practice time)
3. Include revision blocks proportional to consistency score
4. Add buffer weeks for slower learners
5. Balance new learning with revision of mastered topics
6. Include practice tests every 2-3 weeks

Return JSON format:
{
  "summary": {
    "total_weeks": number,
    "daily_hours": number,
    "focus_areas": ["topic1", "topic2"],
    "strategy": "description of overall approach"
  },
  "weeks": [
    {
      "week_number": number,
      "theme": "Week focus theme",
      "primary_topics": ["topic1", "topic2"],
      "activities": [
        { "day": "Mon", "focus": "Topic", "hours": 2, "type": "learn|practice|revise|test" }
      ],
      "milestone": "What to achieve by end of week",
      "is_revision_week": boolean
    }
  ],
  "daily_schedule": {
    "morning": { "activity": "description", "duration_hours": number },
    "afternoon": { "activity": "description", "duration_hours": number },
    "evening": { "activity": "description", "duration_hours": number }
  },
  "practice_tests": [
    { "week": number, "test_type": "Full/Topic", "topics_covered": ["topic"] }
  ],
  "recommendations": [
    "Personalized tip based on student profile"
  ]
}`;

    const userPrompt = `Generate an adaptive study roadmap for:
Subject: ${subject}
Target Grade: ${targetGrade || 'A'}
Exam Date: ${examDate}

Focus especially on weak areas: ${studentContext.weakAreas.map(w => w.topic).join(', ') || 'general improvement'}

Consider the student's ${learningPace} learning pace and ${avgVelocity}% velocity when planning.`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: 'json_object' }
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please add credits.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    let roadmapPlan;
    
    try {
      roadmapPlan = JSON.parse(aiData.choices[0].message.content);
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiData.choices[0].message.content);
      throw new Error('Failed to parse roadmap data');
    }

    // Store the adaptive roadmap
    const { data: savedRoadmap, error: saveError } = await supabase
      .from('adaptive_study_roadmaps')
      .upsert({
        student_id: user.id,
        subject,
        exam_date: examDate,
        target_grade: targetGrade || 'A',
        roadmap_data: roadmapPlan,
        student_context: studentContext,
        generated_at: new Date().toISOString(),
        is_active: true,
      }, {
        onConflict: 'student_id,subject'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving roadmap:', saveError);
      // Continue even if save fails - return the generated roadmap
    }

    return new Response(JSON.stringify({ 
      roadmap: roadmapPlan,
      studentContext,
      saved: !saveError
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in generate-adaptive-roadmap:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
