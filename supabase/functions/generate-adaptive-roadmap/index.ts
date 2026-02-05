import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { getStudentDNA, extractTop5Patterns } from '../_shared/learningDNA.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to interpret DNA patterns for roadmap planning
function interpretDNAForRoadmap(top5Patterns: any[]): {
  preferredLearningStyle: string;
  optimalSessionLength: string;
  recommendedTimeOfDay: string;
  paceAdjustment: string;
  revisionFrequency: string;
  specialConsiderations: string[];
} {
  const result = {
    preferredLearningStyle: 'balanced',
    optimalSessionLength: 'medium (45-60 mins)',
    recommendedTimeOfDay: 'any time',
    paceAdjustment: 'normal',
    revisionFrequency: 'standard',
    specialConsiderations: [] as string[]
  };

  if (!top5Patterns || top5Patterns.length === 0) {
    return result;
  }

  for (const pattern of top5Patterns) {
    const patternName = pattern.pattern_name?.toLowerCase() || '';
    const confidence = pattern.confidence || 0.5;

    // Cognitive patterns
    if (patternName.includes('visual') && confidence > 0.6) {
      result.preferredLearningStyle = 'visual-first (diagrams, charts, mind maps)';
      result.specialConsiderations.push('Include visual aids and diagrams in study materials');
    }
    if (patternName.includes('example') && confidence > 0.6) {
      result.preferredLearningStyle = 'example-based (practical examples before theory)';
      result.specialConsiderations.push('Start each topic with concrete examples');
    }
    if (patternName.includes('analogy') && confidence > 0.6) {
      result.specialConsiderations.push('Use analogies to connect new concepts to familiar ones');
    }
    if (patternName.includes('step_by_step') && confidence > 0.6) {
      result.specialConsiderations.push('Break complex topics into sequential steps');
    }

    // Behavioral patterns - session length
    if (patternName.includes('short_session') && confidence > 0.6) {
      result.optimalSessionLength = 'short (25-30 mins with breaks)';
      result.specialConsiderations.push('Use Pomodoro technique - 25 min study, 5 min break');
    }
    if (patternName.includes('long_session') && confidence > 0.6) {
      result.optimalSessionLength = 'long (90-120 mins deep work)';
      result.specialConsiderations.push('Schedule longer uninterrupted study blocks');
    }

    // Behavioral patterns - time preference
    if (patternName.includes('morning') && confidence > 0.6) {
      result.recommendedTimeOfDay = 'morning (6am-12pm)';
      result.specialConsiderations.push('Schedule difficult topics for morning sessions');
    }
    if (patternName.includes('evening') && confidence > 0.6) {
      result.recommendedTimeOfDay = 'evening (6pm-10pm)';
      result.specialConsiderations.push('Plan most challenging work for evening hours');
    }
    if (patternName.includes('night') && confidence > 0.6) {
      result.recommendedTimeOfDay = 'late night (after 10pm)';
      result.specialConsiderations.push('Allow flexibility for late-night study sessions');
    }

    // Error mastery patterns
    if (patternName.includes('rapid_forgetting') && confidence > 0.6) {
      result.revisionFrequency = 'high (daily micro-revisions)';
      result.specialConsiderations.push('Add daily 10-minute revision blocks');
    }
    if (patternName.includes('calculation_error') && confidence > 0.6) {
      result.specialConsiderations.push('Include extra practice problems for numerical topics');
    }
    if (patternName.includes('conceptual_confusion') && confidence > 0.6) {
      result.specialConsiderations.push('Emphasize conceptual clarity before moving to next topic');
    }

    // Performance patterns
    if (patternName.includes('slow_starter') && confidence > 0.6) {
      result.paceAdjustment = 'gentle start (more time on foundations)';
      result.specialConsiderations.push('Allocate extra time for initial topics');
    }
    if (patternName.includes('fast_finisher') && confidence > 0.6) {
      result.paceAdjustment = 'accelerated end (faster pace after foundations)';
      result.specialConsiderations.push('Plan for acceleration in later weeks');
    }
    if (patternName.includes('consistent_performer') && confidence > 0.6) {
      result.paceAdjustment = 'steady (consistent daily progress)';
    }

    // Meta-cognitive patterns
    if (patternName.includes('self_aware') && confidence > 0.6) {
      result.specialConsiderations.push('Include self-assessment checkpoints');
    }
    if (patternName.includes('needs_structure') && confidence > 0.6) {
      result.specialConsiderations.push('Provide detailed daily schedules and checklists');
    }

    // Affective patterns
    if (patternName.includes('anxiety') && confidence > 0.6) {
      result.specialConsiderations.push('Build in buffer time and avoid cramming');
    }
    if (patternName.includes('motivation_dip') && confidence > 0.6) {
      result.specialConsiderations.push('Place easier/favorite topics in middle of week');
    }
  }

  return result;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Use service role client for all operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Extract token and validate user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      console.error('[generate-adaptive-roadmap] Auth error:', userError);
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { subject, examDate, targetGrade } = await req.json();

    console.log('[generate-adaptive-roadmap] Starting:', { subject, examDate, targetGrade, userId: user.id.substring(0, 8) });

    // 🧬 LEARNING DNA: Fetch student's DNA patterns for personalization
    let dnaInsights = {
      preferredLearningStyle: 'balanced',
      optimalSessionLength: 'medium (45-60 mins)',
      recommendedTimeOfDay: 'any time',
      paceAdjustment: 'normal',
      revisionFrequency: 'standard',
      specialConsiderations: [] as string[]
    };
    let top5Patterns: any[] = [];

    try {
      console.log('[generate-adaptive-roadmap] Fetching Learning DNA...');
      const studentDNA = await getStudentDNA(supabase, user.id);
      
      if (studentDNA) {
        top5Patterns = extractTop5Patterns(studentDNA);
        console.log('[generate-adaptive-roadmap] Top 5 patterns:', top5Patterns);
        
        if (top5Patterns.length > 0) {
          dnaInsights = interpretDNAForRoadmap(top5Patterns);
          console.log('[generate-adaptive-roadmap] DNA insights:', dnaInsights);
        }
      }
    } catch (dnaError) {
      console.error('[generate-adaptive-roadmap] DNA fetch failed (continuing without):', dnaError);
    }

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

    // Prepare context for AI - now includes DNA insights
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
      // 🧬 DNA-based insights
      dnaInsights: {
        preferredLearningStyle: dnaInsights.preferredLearningStyle,
        optimalSessionLength: dnaInsights.optimalSessionLength,
        recommendedTimeOfDay: dnaInsights.recommendedTimeOfDay,
        paceAdjustment: dnaInsights.paceAdjustment,
        revisionFrequency: dnaInsights.revisionFrequency,
        specialConsiderations: dnaInsights.specialConsiderations
      },
      top5Patterns: top5Patterns.map(p => ({
        name: p.pattern_name,
        confidence: Math.round((p.confidence || 0.5) * 100)
      }))
    };

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    // Enhanced system prompt with DNA insights
    const systemPrompt = `You are an expert educational planner creating personalized, adaptive study roadmaps that adapt to each student's unique learning DNA.

STUDENT PROFILE:
- Learning Pace: ${studentContext.learningPace}
- Average Learning Velocity: ${studentContext.avgVelocity}/100
- Consistency Score: ${studentContext.consistencyScore}/100
- Difficulty Comfort Level: ${studentContext.difficultyLevel}%
- Topics Mastered: ${studentContext.totalMastered}
- Weak Areas: ${studentContext.totalWeak}

🧬 LEARNING DNA INSIGHTS (IMPORTANT - personalize based on these):
- Preferred Learning Style: ${dnaInsights.preferredLearningStyle}
- Optimal Session Length: ${dnaInsights.optimalSessionLength}
- Best Time to Study: ${dnaInsights.recommendedTimeOfDay}
- Pace Adjustment: ${dnaInsights.paceAdjustment}
- Revision Frequency: ${dnaInsights.revisionFrequency}
${dnaInsights.specialConsiderations.length > 0 ? `- Special Considerations:\n  ${dnaInsights.specialConsiderations.map(c => `• ${c}`).join('\n  ')}` : ''}

${top5Patterns.length > 0 ? `TOP LEARNING PATTERNS:\n${top5Patterns.map((p, i) => `${i+1}. ${p.pattern_name} (${Math.round((p.confidence || 0.5) * 100)}% confidence)`).join('\n')}` : ''}

WEAK AREAS (Need Priority):
${studentContext.weakAreas.map(w => `- ${w.topic}: ${w.score}%`).join('\n') || 'None identified'}

MASTERED TOPICS (For Reference):
${studentContext.masteredTopics.slice(0, 5).join(', ') || 'None yet'}

TIME AVAILABLE:
- Days until exam: ${studentContext.daysUntilExam}
- Weeks until exam: ${studentContext.weeksUntilExam}

INSTRUCTIONS (CRITICAL - Use DNA insights):
1. Create a week-by-week study plan prioritizing weak areas
2. **ADAPT session lengths based on DNA optimal session length** - if short sessions preferred, plan 25-30 min blocks with breaks
3. **SCHEDULE study times based on DNA time preference** - morning/evening/night
4. **ADJUST pace based on DNA pace adjustment** - slower start or faster finish
5. **SET revision frequency based on DNA** - daily micro-revisions if rapid_forgetting pattern detected
6. Include DNA-specific recommendations in daily schedule
7. Add buffer weeks for slower learners
8. Balance new learning with revision of mastered topics
9. Include practice tests every 2-3 weeks

Return JSON format:
{
  "summary": {
    "total_weeks": number,
    "daily_hours": number,
    "focus_areas": ["topic1", "topic2"],
    "strategy": "description of overall approach incorporating DNA insights"
  },
  "weeks": [
    {
      "week_number": number,
      "theme": "Week focus theme",
      "primary_topics": ["topic1", "topic2"],
      "activities": [
        { "day": "Mon", "focus": "Topic", "hours": 2, "type": "learn|practice|revise|test", "time_of_day": "morning|afternoon|evening" }
      ],
      "milestone": "What to achieve by end of week",
      "is_revision_week": boolean
    }
  ],
  "daily_schedule": {
    "morning": { "activity": "description based on DNA preference", "duration_hours": number },
    "afternoon": { "activity": "description", "duration_hours": number },
    "evening": { "activity": "description", "duration_hours": number }
  },
  "practice_tests": [
    { "week": number, "test_type": "Full/Topic", "topics_covered": ["topic"] }
  ],
  "dna_adaptations": [
    "Specific adaptation made based on DNA pattern"
  ],
  "recommendations": [
    "Personalized tip based on student profile and DNA"
  ]
}`;

    const userPrompt = `Generate an adaptive study roadmap for:
Subject: ${subject}
Target Grade: ${targetGrade || 'A'}
Exam Date: ${examDate}

Focus especially on weak areas: ${studentContext.weakAreas.map(w => w.topic).join(', ') || 'general improvement'}

IMPORTANT: This student's DNA shows they learn best with ${dnaInsights.preferredLearningStyle} approach, prefer ${dnaInsights.optimalSessionLength} study sessions, and study best during ${dnaInsights.recommendedTimeOfDay}. Their pace adjustment is "${dnaInsights.paceAdjustment}" and revision frequency should be "${dnaInsights.revisionFrequency}".

Consider their ${learningPace} learning pace and ${avgVelocity}% velocity when planning.`;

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

    // Store the adaptive roadmap with DNA context
    const { data: savedRoadmap, error: saveError } = await supabase
      .from('adaptive_study_roadmaps')
      .upsert({
        student_id: user.id,
        subject,
        exam_date: examDate,
        target_grade: targetGrade || 'A',
        roadmap_data: roadmapPlan,
        student_context: studentContext, // Now includes DNA insights
        generated_at: new Date().toISOString(),
        is_active: true,
      }, {
        onConflict: 'student_id,subject'
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving roadmap:', saveError);
    }

    console.log('[generate-adaptive-roadmap] Successfully generated DNA-adapted roadmap');

    return new Response(JSON.stringify({ 
      roadmap: roadmapPlan,
      studentContext,
      dnaApplied: top5Patterns.length > 0,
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
