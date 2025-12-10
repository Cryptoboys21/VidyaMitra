import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * Update Student Difficulty - Phase 2 of Adaptive Learning System
 * 
 * This function calculates and updates a student's difficulty level based on:
 * - Test score (70% weight)
 * - Time efficiency (15% weight) 
 * - Hint usage (15% weight)
 * 
 * Called automatically after mastery test completion or can be triggered manually.
 */

interface DifficultyUpdateRequest {
  testSessionId?: string;
  // Or manual calculation inputs
  testScore?: number;
  expectedTimeMinutes?: number;
  actualTimeMinutes?: number;
  hintsUsed?: number;
  maxHints?: number;
  subject?: string;
}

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

    const body: DifficultyUpdateRequest = await req.json();
    
    let testScore: number;
    let timeEfficiency = 1.0; // Default: on-time
    let hintEfficiency = 1.0; // Default: no hints used
    let subject: string | null = null;

    // If testSessionId provided, fetch data from test session
    if (body.testSessionId) {
      const { data: session, error: sessionError } = await supabase
        .from('mastery_test_sessions')
        .select('*')
        .eq('id', body.testSessionId)
        .eq('student_id', user.id)
        .single();

      if (sessionError || !session) {
        throw new Error('Test session not found');
      }

      if (session.status !== 'completed') {
        throw new Error('Test session not completed yet');
      }

      testScore = session.score || 0;
      subject = session.subject;

      // Calculate time efficiency if we have timing data
      if (session.started_at && session.completed_at) {
        const startTime = new Date(session.started_at).getTime();
        const endTime = new Date(session.completed_at).getTime();
        const actualMinutes = (endTime - startTime) / (1000 * 60);
        
        // Expected time: 2-3 minutes per question for 5 questions = 10-15 minutes
        const expectedMinutes = session.total_questions * 2.5;
        
        // Time efficiency: faster is better, but cap at 1.5x
        timeEfficiency = Math.min(1.5, expectedMinutes / Math.max(actualMinutes, 1));
      }

      // Check for hint usage from question responses
      const { data: responses } = await supabase
        .from('mastery_question_responses')
        .select('*')
        .eq('test_session_id', body.testSessionId);

      // For now, assume no explicit hint tracking in responses
      // This can be enhanced when hint tracking is added to the response model
      hintEfficiency = 1.0;

    } else if (body.testScore !== undefined) {
      // Manual input mode
      testScore = body.testScore;
      subject = body.subject || null;

      if (body.expectedTimeMinutes && body.actualTimeMinutes) {
        timeEfficiency = Math.min(1.5, body.expectedTimeMinutes / Math.max(body.actualTimeMinutes, 1));
      }

      if (body.hintsUsed !== undefined && body.maxHints !== undefined && body.maxHints > 0) {
        hintEfficiency = 1 - (body.hintsUsed / body.maxHints);
      }
    } else {
      throw new Error('Either testSessionId or testScore is required');
    }

    // Get current learning profile
    const { data: profile, error: profileError } = await supabase
      .from('student_learning_profiles')
      .select('*')
      .eq('student_id', user.id)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      throw profileError;
    }

    // Current values or defaults
    const currentDifficultyLevel = profile?.current_difficulty_level ?? 0.5;
    const progressionRate = profile?.difficulty_progression_rate ?? 0.05;

    // ============= DIFFICULTY ADJUSTMENT ALGORITHM =============
    // 
    // Score Impact (70% weight):
    // - Score >= 90%: Strong positive (+0.15 to +0.20)
    // - Score 80-89%: Positive (+0.05 to +0.10)
    // - Score 70-79%: Slight positive (+0.01 to +0.05)
    // - Score 60-69%: Slight negative (-0.01 to -0.05)
    // - Score 50-59%: Negative (-0.05 to -0.10)
    // - Score < 50%: Strong negative (-0.10 to -0.15)
    //
    // Time Efficiency (15% weight):
    // - timeEfficiency > 1.2: Bonus (faster than expected)
    // - timeEfficiency 0.8-1.2: Neutral
    // - timeEfficiency < 0.8: Penalty (slower than expected)
    //
    // Hint Efficiency (15% weight):
    // - No hints: Bonus
    // - Few hints: Neutral
    // - Many hints: Penalty

    // Calculate score impact (-0.3 to +0.3 range)
    const scoreNormalized = testScore / 100;
    const scoreImpact = (scoreNormalized - 0.7) * 0.5; // Center around 70% pass mark

    // Calculate time impact (-0.15 to +0.15 range)
    const timeImpact = (timeEfficiency - 1.0) * 0.15;

    // Calculate hint impact (-0.15 to +0.15 range)
    const hintImpact = (hintEfficiency - 0.5) * 0.3;

    // Weighted combination
    const totalAdjustment = (scoreImpact * 0.70) + (timeImpact * 0.15) + (hintImpact * 0.15);

    // Apply progression rate as a multiplier
    const adjustmentWithRate = totalAdjustment * (progressionRate * 10); // Scale up since progression rate is small

    // Calculate new difficulty level (capped 0.1 to 1.0)
    const newDifficultyLevel = Math.max(0.1, Math.min(1.0, 
      currentDifficultyLevel + adjustmentWithRate
    ));

    // Determine new learning pace based on recent performance
    let newLearningPace = profile?.learning_pace ?? 'moderate';
    const totalTestsTaken = (profile?.total_mastery_tests_taken ?? 0) + 1;
    const totalTestsPassed = (profile?.total_mastery_tests_passed ?? 0) + (testScore >= 70 ? 1 : 0);
    const passRate = totalTestsPassed / totalTestsTaken;

    if (passRate >= 0.8 && newDifficultyLevel >= 0.6) {
      newLearningPace = 'fast';
    } else if (passRate <= 0.5 || newDifficultyLevel <= 0.3) {
      newLearningPace = 'slow';
    } else {
      newLearningPace = 'moderate';
    }

    // Update or create learning profile
    const updateData = {
      current_difficulty_level: newDifficultyLevel,
      learning_pace: newLearningPace,
      updated_at: new Date().toISOString(),
    };

    if (profile) {
      const { error: updateError } = await supabase
        .from('student_learning_profiles')
        .update(updateData)
        .eq('student_id', user.id);

      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from('student_learning_profiles')
        .insert({
          student_id: user.id,
          ...updateData,
        });

      if (insertError) throw insertError;
    }

    // Log the adjustment for debugging and analytics
    console.log(`Difficulty adjustment for user ${user.id}:`, {
      subject,
      testScore,
      previousLevel: currentDifficultyLevel.toFixed(3),
      newLevel: newDifficultyLevel.toFixed(3),
      change: (newDifficultyLevel - currentDifficultyLevel).toFixed(3),
      factors: {
        scoreImpact: scoreImpact.toFixed(3),
        timeImpact: timeImpact.toFixed(3),
        hintImpact: hintImpact.toFixed(3),
        totalAdjustment: adjustmentWithRate.toFixed(3),
      },
      newLearningPace,
    });

    return new Response(
      JSON.stringify({
        success: true,
        previousDifficultyLevel: currentDifficultyLevel,
        newDifficultyLevel,
        difficultyChange: newDifficultyLevel - currentDifficultyLevel,
        learningPace: newLearningPace,
        factors: {
          testScore,
          scoreImpact,
          timeEfficiency,
          timeImpact,
          hintEfficiency,
          hintImpact,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in update-student-difficulty:', error);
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
