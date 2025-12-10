import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface UpdateRequest {
  // Session-based updates
  sessionDurationMinutes?: number;
  studyTime?: 'morning' | 'afternoon' | 'evening' | 'night';
  
  // Preference updates
  preferredHintLevel?: 1 | 2 | 3;
  
  // Analogy/misconception tracking
  effectiveAnalogy?: {
    subject: string;
    topic: string;
    analogy: string;
  };
  misconception?: {
    subject: string;
    topic: string;
    misconception: string;
  };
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
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const updates: UpdateRequest = await req.json();

    // Get current profile
    let { data: profile, error: profileError } = await supabase
      .from('student_learning_profiles')
      .select('*')
      .eq('student_id', user.id)
      .single();

    if (profileError && profileError.code === 'PGRST116') {
      // Create profile if doesn't exist
      const { data: newProfile, error: createError } = await supabase
        .from('student_learning_profiles')
        .insert({ student_id: user.id })
        .select()
        .single();

      if (createError) {
        throw new Error('Failed to create learning profile');
      }
      profile = newProfile;
    } else if (profileError) {
      throw profileError;
    }

    // Build update object
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString()
    };

    // Update session duration average
    if (updates.sessionDurationMinutes !== undefined) {
      const currentAvg = profile.avg_session_duration_minutes || 0;
      const totalTests = profile.total_mastery_tests_taken || 0;
      
      // Calculate running average
      if (totalTests === 0) {
        updateData.avg_session_duration_minutes = updates.sessionDurationMinutes;
      } else {
        updateData.avg_session_duration_minutes = 
          (currentAvg * totalTests + updates.sessionDurationMinutes) / (totalTests + 1);
      }
      
      // Update preferred session length based on actual usage
      updateData.preferred_session_length = Math.round(updateData.avg_session_duration_minutes);
    }

    // Update preferred study time based on when they actually study
    if (updates.studyTime) {
      // Simple approach: use the most recent study time
      // A more sophisticated approach would track frequency
      updateData.preferred_study_time = updates.studyTime;
    }

    // Update hint preference
    if (updates.preferredHintLevel !== undefined) {
      updateData.preferred_hint_level = updates.preferredHintLevel;
    }

    // Track effective analogy
    if (updates.effectiveAnalogy) {
      const currentAnalogies = Array.isArray(profile.analogies_that_worked) 
        ? profile.analogies_that_worked 
        : [];
      
      // Check if this analogy already exists
      const existingIndex = currentAnalogies.findIndex(
        (a: any) => a.subject === updates.effectiveAnalogy!.subject && 
                    a.topic === updates.effectiveAnalogy!.topic &&
                    a.analogy === updates.effectiveAnalogy!.analogy
      );

      if (existingIndex >= 0) {
        // Increment success count
        currentAnalogies[existingIndex].success_count = 
          (currentAnalogies[existingIndex].success_count || 1) + 1;
        updateData.analogies_that_worked = currentAnalogies;
      } else {
        // Add new analogy
        updateData.analogies_that_worked = [
          ...currentAnalogies,
          {
            ...updates.effectiveAnalogy,
            success_count: 1,
            added_at: new Date().toISOString()
          }
        ];
      }
    }

    // Track misconception
    if (updates.misconception) {
      const currentMisconceptions = Array.isArray(profile.misconceptions_identified)
        ? profile.misconceptions_identified
        : [];
      
      // Check if this misconception already exists
      const existingIndex = currentMisconceptions.findIndex(
        (m: any) => m.subject === updates.misconception!.subject &&
                    m.topic === updates.misconception!.topic &&
                    m.misconception === updates.misconception!.misconception
      );

      if (existingIndex >= 0) {
        // Increment occurrence count
        currentMisconceptions[existingIndex].times_occurred = 
          (currentMisconceptions[existingIndex].times_occurred || 1) + 1;
        currentMisconceptions[existingIndex].last_occurred_at = new Date().toISOString();
        updateData.misconceptions_identified = currentMisconceptions;
      } else {
        // Add new misconception
        updateData.misconceptions_identified = [
          ...currentMisconceptions,
          {
            ...updates.misconception,
            times_occurred: 1,
            first_occurred_at: new Date().toISOString(),
            last_occurred_at: new Date().toISOString()
          }
        ];
      }
    }

    // Apply updates
    const { data: updatedProfile, error: updateError } = await supabase
      .from('student_learning_profiles')
      .update(updateData)
      .eq('student_id', user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating learning profile:', updateError);
      throw updateError;
    }

    console.log(`Updated learning profile for student ${user.id}:`, Object.keys(updateData));

    return new Response(
      JSON.stringify({ 
        success: true, 
        profile: updatedProfile 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in update-learning-profile:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
