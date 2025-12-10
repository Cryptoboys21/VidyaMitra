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
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { studentId } = await req.json().catch(() => ({}));
    const targetStudentId = studentId || user.id;

    // Check if user has access to this student's profile
    if (targetStudentId !== user.id) {
      const { data: parentRelation } = await supabase
        .from('parent_students')
        .select('id')
        .eq('parent_id', user.id)
        .eq('student_id', targetStudentId)
        .single();

      if (!parentRelation) {
        return new Response(
          JSON.stringify({ error: 'Access denied' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Get or create learning profile
    let { data: profile, error: profileError } = await supabase
      .from('student_learning_profiles')
      .select('*')
      .eq('student_id', targetStudentId)
      .single();

    if (profileError && profileError.code === 'PGRST116') {
      // Profile doesn't exist, create it
      const { data: newProfile, error: createError } = await supabase
        .from('student_learning_profiles')
        .insert({ student_id: targetStudentId })
        .select()
        .single();

      if (createError) {
        console.error('Error creating learning profile:', createError);
        return new Response(
          JSON.stringify({ error: 'Failed to create learning profile' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      profile = newProfile;
    } else if (profileError) {
      console.error('Error fetching learning profile:', profileError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch learning profile' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Calculate additional metrics
    const overallAccuracy = profile.total_questions_attempted > 0
      ? (profile.total_questions_correct / profile.total_questions_attempted) * 100
      : 0;

    const masteryPassRate = profile.total_mastery_tests_taken > 0
      ? (profile.total_mastery_tests_passed / profile.total_mastery_tests_taken) * 100
      : 0;

    // Get difficulty label
    const getDifficultyLabel = (level: number) => {
      if (level < 0.25) return 'Beginner';
      if (level < 0.5) return 'Intermediate';
      if (level < 0.75) return 'Advanced';
      return 'Expert';
    };

    // Get pace description
    const getPaceDescription = (pace: string) => {
      switch (pace) {
        case 'fast': return 'You learn quickly and are ready for advanced challenges!';
        case 'slow': return 'Take your time - we\'ll adjust to help you master each concept.';
        default: return 'You\'re progressing at a steady pace. Keep it up!';
      }
    };

    const response = {
      profile,
      computed: {
        overallAccuracy: Math.round(overallAccuracy * 10) / 10,
        masteryPassRate: Math.round(masteryPassRate * 10) / 10,
        difficultyLabel: getDifficultyLabel(profile.current_difficulty_level),
        paceDescription: getPaceDescription(profile.learning_pace),
        weakConceptsCount: Array.isArray(profile.weak_concepts) ? profile.weak_concepts.length : 0,
        masteredConceptsCount: Array.isArray(profile.mastered_concepts) ? profile.mastered_concepts.length : 0,
      }
    };

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in get-learning-profile:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
