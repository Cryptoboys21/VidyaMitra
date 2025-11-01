import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { subject, topic } = await req.json();

    if (!subject || !topic) {
      throw new Error('Subject and topic are required');
    }

    console.log(`Getting mastery status for ${subject} - ${topic} for user ${user.id}`);

    // Get topic mastery record
    const { data: mastery, error: masteryError } = await supabase
      .from('topic_mastery')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .eq('topic', topic)
      .single();

    if (masteryError && masteryError.code !== 'PGRST116') {
      throw masteryError;
    }

    // Get active test session if exists
    let activeSession = null;
    if (mastery && mastery.mastery_status === 'testing') {
      const { data: session } = await supabase
        .from('mastery_test_sessions')
        .select('*')
        .eq('topic_mastery_id', mastery.id)
        .eq('status', 'in_progress')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      activeSession = session;
    }

    // Get suggested next topics based on curriculum
    let suggestedTopics = [];
    if (mastery && mastery.mastery_status === 'mastered') {
      const { data: curriculumTopics } = await supabase
        .from('curriculum')
        .select('topic, difficulty, prerequisites')
        .eq('subject', subject)
        .order('order_index', { ascending: true });

      if (curriculumTopics) {
        // Get all mastered topics for this student and subject
        const { data: masteredTopics } = await supabase
          .from('topic_mastery')
          .select('topic')
          .eq('student_id', user.id)
          .eq('subject', subject)
          .eq('mastery_status', 'mastered');

        const masteredTopicNames = masteredTopics?.map(t => t.topic) || [];

        // Find topics that:
        // 1. Are not yet mastered
        // 2. Have prerequisites met (all prerequisites are mastered)
        suggestedTopics = curriculumTopics
          .filter(t => {
            if (masteredTopicNames.includes(t.topic)) return false;
            
            const prereqs = t.prerequisites || [];
            if (prereqs.length === 0) return true;
            
            return prereqs.every((prereq: string) => masteredTopicNames.includes(prereq));
          })
          .slice(0, 3)
          .map(t => t.topic);
      }
    }

    const status = {
      hasMastery: !!mastery,
      masteryStatus: mastery?.mastery_status || 'learning',
      masteryScore: mastery?.mastery_score || 0,
      questionsAnswered: mastery?.questions_answered || 0,
      questionsCorrect: mastery?.questions_correct || 0,
      attempts: mastery?.attempts || 0,
      canProgress: mastery?.mastery_status === 'mastered',
      masteredAt: mastery?.mastered_at || null,
      activeSession: activeSession ? {
        id: activeSession.id,
        questionsAnswered: activeSession.questions_answered,
        totalQuestions: activeSession.total_questions,
        correctAnswers: activeSession.correct_answers,
        questions: activeSession.questions_data,
      } : null,
      suggestedTopics,
    };

    console.log(`Mastery status retrieved: ${status.masteryStatus}`);

    return new Response(
      JSON.stringify(status),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in get-mastery-status:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
