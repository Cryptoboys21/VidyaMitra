import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { updateDNAFromEvent } from '../_shared/learningDNA.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// SM-2 Algorithm intervals (in days)
const SM2_INTERVALS = [1, 3, 7, 14, 30, 60, 120];

function calculateNextReviewDate(
  lastReviewDate: Date,
  performanceRating: number, // 0-5 scale
  currentInterval: number
): { nextDate: Date; newInterval: number; easeFactor: number } {
  let easeFactor = 2.5 + (0.1 - (5 - performanceRating) * (0.08 + (5 - performanceRating) * 0.02));
  easeFactor = Math.max(1.3, easeFactor);
  
  let newInterval: number;
  
  if (performanceRating < 3) {
    // Failed - reset to beginning
    newInterval = 1;
  } else {
    const intervalIndex = SM2_INTERVALS.indexOf(currentInterval);
    if (intervalIndex === -1 || intervalIndex >= SM2_INTERVALS.length - 1) {
      newInterval = Math.round(currentInterval * easeFactor);
    } else {
      newInterval = SM2_INTERVALS[intervalIndex + 1];
    }
  }
  
  const nextDate = new Date(lastReviewDate);
  nextDate.setDate(nextDate.getDate() + newInterval);
  
  return { nextDate, newInterval, easeFactor };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const requestBody = await req.json();
    const { action, topicId, performanceRating, subject, topic } = requestBody;

    console.log('[calculate-review-schedule] Action:', action, 'User:', user.id.substring(0, 8));

    if (action === 'get-due-reviews') {
      // Get topics due for review
      const today = new Date().toISOString().split('T')[0];
      
      const { data: dueReviews, error: reviewError } = await supabaseClient
        .from('spaced_repetition_schedule')
        .select('*')
        .eq('student_id', user.id)
        .lte('next_review_date', today)
        .eq('is_active', true)
        .order('next_review_date', { ascending: true });
      
      if (reviewError) throw reviewError;
      
      // Also get upcoming reviews (next 7 days)
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      
      const { data: upcomingReviews, error: upcomingError } = await supabaseClient
        .from('spaced_repetition_schedule')
        .select('*')
        .eq('student_id', user.id)
        .gt('next_review_date', today)
        .lte('next_review_date', nextWeek.toISOString().split('T')[0])
        .eq('is_active', true)
        .order('next_review_date', { ascending: true });
      
      if (upcomingError) throw upcomingError;
      
      return new Response(JSON.stringify({
        dueReviews: dueReviews || [],
        upcomingReviews: upcomingReviews || [],
        totalDue: dueReviews?.length || 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'complete-review') {
      if (!topicId || performanceRating === undefined) {
        return new Response(JSON.stringify({ error: 'Missing topicId or performanceRating' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Get current schedule
      const { data: currentSchedule, error: scheduleError } = await supabaseClient
        .from('spaced_repetition_schedule')
        .select('*')
        .eq('id', topicId)
        .eq('student_id', user.id)
        .single();
      
      if (scheduleError) throw scheduleError;
      
      // Calculate next review using SM-2
      const { nextDate, newInterval, easeFactor } = calculateNextReviewDate(
        new Date(),
        performanceRating,
        currentSchedule.current_interval_days
      );
      
      // Update schedule
      const { data: updatedSchedule, error: updateError } = await supabaseClient
        .from('spaced_repetition_schedule')
        .update({
          last_reviewed_at: new Date().toISOString(),
          next_review_date: nextDate.toISOString().split('T')[0],
          current_interval_days: newInterval,
          ease_factor: easeFactor,
          review_count: currentSchedule.review_count + 1,
          streak: performanceRating >= 3 ? currentSchedule.streak + 1 : 0,
          updated_at: new Date().toISOString()
        })
        .eq('id', topicId)
        .select()
        .single();
      
      if (updateError) throw updateError;
      
      // Log review history
      await supabaseClient
        .from('review_history')
        .insert({
          schedule_id: topicId,
          student_id: user.id,
          performance_rating: performanceRating,
          interval_before: currentSchedule.current_interval_days,
          interval_after: newInterval
        });

      // 🧬 LEARNING DNA: Track topic_review event for adaptive learning
      try {
        const retentionScore = performanceRating / 5; // Normalize to 0-1
        const daysSinceLearning = currentSchedule.current_interval_days;
        
        console.log('[calculate-review-schedule] Tracking DNA topic_review event');
        
        await updateDNAFromEvent(supabaseClient, user.id, {
          event_type: 'topic_review',
          event_source: 'spaced-repetition',
          subject: currentSchedule.subject,
          topic: currentSchedule.topic,
          event_data: {
            retention_score: retentionScore,
            days_since_learning: daysSinceLearning,
            performance_rating: performanceRating,
            review_count: currentSchedule.review_count + 1,
            streak: performanceRating >= 3 ? currentSchedule.streak + 1 : 0,
            interval_before: currentSchedule.current_interval_days,
            interval_after: newInterval,
            ease_factor: easeFactor,
            passed: performanceRating >= 3,
            on_schedule: true // They reviewed when scheduled
          }
        });
        
        console.log('[calculate-review-schedule] DNA topic_review tracked successfully');
      } catch (dnaError) {
        console.error('[calculate-review-schedule] DNA tracking failed (non-critical):', dnaError);
      }
      
      return new Response(JSON.stringify({
        success: true,
        schedule: updatedSchedule,
        nextReviewDate: nextDate.toISOString().split('T')[0]
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'add-to-review') {
      // Add a new topic to spaced repetition
      const topicName = requestBody.topic;
      const topicSubject = requestBody.subject;
      
      if (!topicName || !topicSubject) {
        return new Response(JSON.stringify({ error: 'Missing topic or subject' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      // Check if already exists
      const { data: existing } = await supabaseClient
        .from('spaced_repetition_schedule')
        .select('id')
        .eq('student_id', user.id)
        .eq('topic', topicName)
        .eq('subject', topicSubject)
        .single();
      
      if (existing) {
        return new Response(JSON.stringify({ error: 'Topic already in review schedule' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const { data: newSchedule, error: insertError } = await supabaseClient
        .from('spaced_repetition_schedule')
        .insert({
          student_id: user.id,
          topic: topicName,
          subject: topicSubject,
          next_review_date: tomorrow.toISOString().split('T')[0],
          current_interval_days: 1,
          ease_factor: 2.5,
          review_count: 0,
          streak: 0,
          is_active: true
        })
        .select()
        .single();
      
      if (insertError) throw insertError;
      
      return new Response(JSON.stringify({
        success: true,
        schedule: newSchedule
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'get-stats') {
      // Get review statistics
      const { data: schedules, error: statsError } = await supabaseClient
        .from('spaced_repetition_schedule')
        .select('*')
        .eq('student_id', user.id)
        .eq('is_active', true);
      
      if (statsError) throw statsError;
      
      const today = new Date().toISOString().split('T')[0];
      const stats = {
        totalTopics: schedules?.length || 0,
        dueToday: schedules?.filter(s => s.next_review_date <= today).length || 0,
        totalReviews: schedules?.reduce((acc, s) => acc + s.review_count, 0) || 0,
        avgStreak: schedules?.length 
          ? Math.round(schedules.reduce((acc, s) => acc + s.streak, 0) / schedules.length)
          : 0,
        masteredTopics: schedules?.filter(s => s.current_interval_days >= 30).length || 0
      };
      
      return new Response(JSON.stringify(stats), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in calculate-review-schedule:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
