import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Earning rules configuration
const EARNING_RULES = {
  // Mastery test rewards based on attempt number
  mastery_test: {
    1: 100,  // 1st attempt
    2: 50,   // 2nd attempt
    3: 25,   // 3rd attempt
    default: 10  // 4th+ attempts
  },
  // Streak rewards
  streaks: {
    daily_practice: 15,      // 45+ mins daily
    streak_3_day: 45,        // 3-day bonus
    streak_7_day: 105,       // 7-day bonus
    streak_30_day: 500       // 30-day bonus + badge
  },
  // Module mastery rewards
  module_mastery: {
    topic: 75,               // 85% avg on topic
    chapter: 200,            // 90% avg on chapter
    subject: 500             // 95% avg on subject
  },
  // Daily challenge rewards
  daily_challenge: {
    completion: 20,          // 10 questions 90%+
    peak_hour: 10            // 6-8 AM or 8-10 PM bonus
  }
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Initialize Supabase client with service role for atomic operations
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Verify user from auth header
    const supabaseAuth = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_ANON_KEY')!
    );
    
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(
      authHeader.replace('Bearer ', '')
    );
    
    if (authError || !user) {
      console.error('Auth error:', authError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse request body
    const body = await req.json();
    const { 
      source_type,  // 'mastery_test', 'streak', 'module_mastery', 'daily_challenge'
      source_id,    // Optional: reference to the source (test session id, etc.)
      metadata      // Additional data based on source type
    } = body;

    if (!source_type) {
      return new Response(
        JSON.stringify({ error: 'source_type is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let coinsToAward = 0;
    let description = '';

    // Calculate coins based on source type
    switch (source_type) {
      case 'mastery_test': {
        const attemptNumber = metadata?.attempt_number || 1;
        const topic = metadata?.topic || 'Unknown Topic';
        const score = metadata?.score || 0;
        
        // Only award if passed (score >= 70%)
        if (score < 70) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: 'Test not passed - minimum 70% required',
              coins_awarded: 0 
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        if (attemptNumber <= 3) {
          coinsToAward = EARNING_RULES.mastery_test[attemptNumber as 1 | 2 | 3];
        } else {
          coinsToAward = EARNING_RULES.mastery_test.default;
        }
        description = `Mastery Test: ${topic} (Attempt #${attemptNumber}, Score: ${score}%)`;
        break;
      }

      case 'streak': {
        const streakType = metadata?.streak_type; // 'daily', '3_day', '7_day', '30_day'
        const streakDays = metadata?.streak_days || 0;
        
        switch (streakType) {
          case 'daily':
            coinsToAward = EARNING_RULES.streaks.daily_practice;
            description = `Daily Practice Streak (45+ mins) - Day ${streakDays}`;
            break;
          case '3_day':
            coinsToAward = EARNING_RULES.streaks.streak_3_day;
            description = '3-Day Streak Bonus 🔥';
            break;
          case '7_day':
            coinsToAward = EARNING_RULES.streaks.streak_7_day;
            description = '7-Day Streak Bonus 🔥🔥';
            break;
          case '30_day':
            coinsToAward = EARNING_RULES.streaks.streak_30_day;
            description = '30-Day Streak Bonus + Badge 🏆';
            break;
          default:
            return new Response(
              JSON.stringify({ error: 'Invalid streak_type' }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }
        break;
      }

      case 'module_mastery': {
        const masteryLevel = metadata?.mastery_level; // 'topic', 'chapter', 'subject'
        const name = metadata?.name || 'Unknown';
        const averageScore = metadata?.average_score || 0;
        
        // Validate score thresholds
        const thresholds: Record<string, number> = { topic: 85, chapter: 90, subject: 95 };
        if (averageScore < (thresholds[masteryLevel] || 100)) {
          return new Response(
            JSON.stringify({ 
              success: false, 
              error: `Score below threshold for ${masteryLevel} mastery`,
              required: thresholds[masteryLevel],
              actual: averageScore,
              coins_awarded: 0 
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        switch (masteryLevel) {
          case 'topic':
            coinsToAward = EARNING_RULES.module_mastery.topic;
            description = `Topic Mastery: ${name} (${averageScore}% avg)`;
            break;
          case 'chapter':
            coinsToAward = EARNING_RULES.module_mastery.chapter;
            description = `Chapter Mastery: ${name} (${averageScore}% avg)`;
            break;
          case 'subject':
            coinsToAward = EARNING_RULES.module_mastery.subject;
            description = `Subject Mastery: ${name} (${averageScore}% avg) 🎓`;
            break;
          default:
            return new Response(
              JSON.stringify({ error: 'Invalid mastery_level' }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }
        break;
      }

      case 'daily_challenge': {
        const challengeType = metadata?.challenge_type; // 'completion', 'peak_hour'
        const questionsCompleted = metadata?.questions_completed || 0;
        const accuracy = metadata?.accuracy || 0;
        
        if (challengeType === 'completion') {
          // Require 10 questions with 90%+ accuracy
          if (questionsCompleted < 10 || accuracy < 90) {
            return new Response(
              JSON.stringify({ 
                success: false, 
                error: 'Daily challenge requires 10 questions with 90%+ accuracy',
                questions_completed: questionsCompleted,
                accuracy: accuracy,
                coins_awarded: 0 
              }),
              { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
          coinsToAward = EARNING_RULES.daily_challenge.completion;
          description = `Daily Challenge Completed (${questionsCompleted} questions, ${accuracy}% accuracy)`;
        } else if (challengeType === 'peak_hour') {
          // Check if current time is during peak hours (6-8 AM or 8-10 PM IST)
          const now = new Date();
          const istHour = (now.getUTCHours() + 5.5) % 24;
          const isPeakHour = (istHour >= 6 && istHour < 8) || (istHour >= 20 && istHour < 22);
          
          if (!isPeakHour) {
            return new Response(
              JSON.stringify({ 
                success: false, 
                error: 'Peak hour bonus only available during 6-8 AM or 8-10 PM IST',
                current_ist_hour: Math.floor(istHour),
                coins_awarded: 0 
              }),
              { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
          coinsToAward = EARNING_RULES.daily_challenge.peak_hour;
          description = 'Peak Hour Learning Bonus ⏰';
        } else {
          return new Response(
            JSON.stringify({ error: 'Invalid challenge_type' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown source_type: ${source_type}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    // Award coins using atomic database function
    const { data: awardResult, error: awardError } = await supabase.rpc('award_educoins', {
      p_user_id: user.id,
      p_amount: coinsToAward,
      p_source_type: source_type,
      p_source_id: source_id || null,
      p_description: description
    });

    if (awardError) {
      console.error('Award error:', awardError);
      return new Response(
        JSON.stringify({ error: 'Failed to award coins', details: awardError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = awardResult?.[0];

    console.log(`Awarded ${result?.out_coins_awarded || 0} EduCoins to user ${user.id} for ${source_type}`);

    return new Response(
      JSON.stringify({
        success: result?.out_success || false,
        coins_awarded: result?.out_coins_awarded || 0,
        new_balance: result?.out_new_balance || 0,
        monthly_earned: result?.out_monthly_earned || 0,
        monthly_limit_reached: result?.out_monthly_limit_reached || false,
        description: description,
        error_message: result?.out_error_message || null
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in award-educoins:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});