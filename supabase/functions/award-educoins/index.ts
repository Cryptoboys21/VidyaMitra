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
      source_id,    // Required for verifiable sources; references actual record
      metadata
    } = body;

    if (!source_type) {
      return new Response(
        JSON.stringify({ error: 'source_type is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Detect trusted service-role caller (used by internal scheduled jobs).
    const isServiceRoleCall = authHeader.replace('Bearer ', '') === supabaseServiceKey;

    let coinsToAward = 0;
    let description = '';

    // SECURITY: All scoring-related metadata must be verified server-side against
    // the database. Never trust client-supplied score/attempt/accuracy values.
    switch (source_type) {
      case 'mastery_test': {
        if (!source_id) {
          return new Response(
            JSON.stringify({ error: 'source_id (test_session_id) required for mastery_test' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Verify the test session belongs to this user and is genuinely passed.
        const { data: session, error: sessionError } = await supabase
          .from('mastery_test_sessions')
          .select('id, student_id, status, score, topic, topic_mastery_id, created_at')
          .eq('id', source_id)
          .eq('student_id', user.id)
          .maybeSingle();

        if (sessionError || !session) {
          return new Response(
            JSON.stringify({ error: 'Mastery test session not found for this user' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (session.status !== 'completed') {
          return new Response(
            JSON.stringify({ success: false, error: 'Test not completed', coins_awarded: 0 }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const verifiedScore = Number(session.score ?? 0);
        if (verifiedScore < 70) {
          return new Response(
            JSON.stringify({
              success: false,
              error: 'Test not passed - minimum 70% required',
              coins_awarded: 0
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Prevent double-awarding for the same session.
        const { data: existing } = await supabase
          .from('educoin_transactions')
          .select('id')
          .eq('user_id', user.id)
          .eq('source_type', 'mastery_test')
          .eq('source_id', source_id)
          .maybeSingle();

        if (existing) {
          return new Response(
            JSON.stringify({ success: false, error: 'Already awarded for this test', coins_awarded: 0 }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Derive verified attempt number from topic_mastery.attempts (server-side truth).
        let verifiedAttempt = 1;
        if (session.topic_mastery_id) {
          const { data: tm } = await supabase
            .from('topic_mastery')
            .select('attempts')
            .eq('id', session.topic_mastery_id)
            .maybeSingle();
          if (tm?.attempts) verifiedAttempt = Math.max(1, Number(tm.attempts));
        }

        if (verifiedAttempt <= 3) {
          coinsToAward = EARNING_RULES.mastery_test[verifiedAttempt as 1 | 2 | 3];
        } else {
          coinsToAward = EARNING_RULES.mastery_test.default;
        }
        description = `Mastery Test: ${session.topic ?? 'Unknown Topic'} (Attempt #${verifiedAttempt}, Score: ${verifiedScore}%)`;
        break;
      }

      case 'streak':
      case 'daily_challenge': {
        // These rewards are not currently verifiable from a single client-supplied
        // identifier. Only allow trusted internal callers (service-role) to award
        // them — for example, a scheduled job that recomputes streaks server-side.
        if (!isServiceRoleCall) {
          return new Response(
            JSON.stringify({ error: 'This reward type can only be issued by internal scheduled jobs' }),
            { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (source_type === 'streak') {
          const streakType = metadata?.streak_type;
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
        } else {
          const challengeType = metadata?.challenge_type;
          if (challengeType === 'completion') {
            coinsToAward = EARNING_RULES.daily_challenge.completion;
            description = 'Daily Challenge Completed';
          } else if (challengeType === 'peak_hour') {
            coinsToAward = EARNING_RULES.daily_challenge.peak_hour;
            description = 'Peak Hour Learning Bonus ⏰';
          } else {
            return new Response(
              JSON.stringify({ error: 'Invalid challenge_type' }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
        break;
      }

      case 'module_mastery': {
        // Verify against topic_mastery using source_id.
        if (!source_id) {
          return new Response(
            JSON.stringify({ error: 'source_id (topic_mastery_id) required for module_mastery' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const masteryLevel = metadata?.mastery_level; // 'topic', 'chapter', 'subject'
        const thresholds: Record<string, number> = { topic: 85, chapter: 90, subject: 95 };
        const required = thresholds[masteryLevel];
        if (!required) {
          return new Response(
            JSON.stringify({ error: 'Invalid mastery_level' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { data: tm, error: tmError } = await supabase
          .from('topic_mastery')
          .select('id, student_id, mastery_score, mastery_status, topic')
          .eq('id', source_id)
          .eq('student_id', user.id)
          .maybeSingle();

        if (tmError || !tm) {
          return new Response(
            JSON.stringify({ error: 'Mastery record not found for this user' }),
            { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const verifiedScore = Number(tm.mastery_score ?? 0);
        if (verifiedScore < required) {
          return new Response(
            JSON.stringify({
              success: false,
              error: `Score below threshold for ${masteryLevel} mastery`,
              required,
              actual: verifiedScore,
              coins_awarded: 0
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Prevent double-awarding for the same mastery record + level.
        const dedupeSource = `module_mastery:${masteryLevel}`;
        const { data: existing } = await supabase
          .from('educoin_transactions')
          .select('id')
          .eq('user_id', user.id)
          .eq('source_type', dedupeSource)
          .eq('source_id', source_id)
          .maybeSingle();
        if (existing) {
          return new Response(
            JSON.stringify({ success: false, error: 'Already awarded for this mastery record', coins_awarded: 0 }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        coinsToAward = EARNING_RULES.module_mastery[masteryLevel as 'topic' | 'chapter' | 'subject'];
        description = `${masteryLevel.charAt(0).toUpperCase()+masteryLevel.slice(1)} Mastery: ${tm.topic ?? 'Unknown'} (${verifiedScore}%)`;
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