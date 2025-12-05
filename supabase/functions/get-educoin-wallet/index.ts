import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Voucher brands configuration for reference
const VOUCHER_BRANDS = {
  shopping: [
    { id: 'amazon', name: 'Amazon', logo: '🛒', color: '#FF9900' },
    { id: 'flipkart', name: 'Flipkart', logo: '🛍️', color: '#2874F0' },
    { id: 'myntra', name: 'Myntra', logo: '👗', color: '#FF3F6C' },
    { id: 'nykaa', name: 'Nykaa', logo: '💄', color: '#FC2779' },
  ],
  food: [
    { id: 'zomato', name: 'Zomato', logo: '🍕', color: '#E23744' },
    { id: 'swiggy', name: 'Swiggy', logo: '🍔', color: '#FC8019' },
    { id: 'zepto', name: 'Zepto', logo: '⚡', color: '#8B5CF6' },
    { id: 'blinkit', name: 'Blinkit', logo: '🚀', color: '#F8CB46' },
  ],
  telecom: [
    { id: 'airtel', name: 'Airtel', logo: '📱', color: '#ED1C24' },
    { id: 'jio', name: 'Jio', logo: '📶', color: '#0A3B98' },
    { id: 'vi', name: 'Vi', logo: '📡', color: '#ED1D25' },
  ],
  entertainment: [
    { id: 'netflix', name: 'Netflix', logo: '🎬', color: '#E50914' },
    { id: 'spotify', name: 'Spotify', logo: '🎵', color: '#1DB954' },
    { id: 'bookmyshow', name: 'BookMyShow', logo: '🎭', color: '#D23A57' },
  ],
  other: [
    { id: 'decathlon', name: 'Decathlon', logo: '⚽', color: '#007DBC' },
    { id: 'bigbazaar', name: 'Big Bazaar', logo: '🏪', color: '#D91F3A' },
    { id: 'croma', name: 'Croma', logo: '💻', color: '#00A651' },
  ]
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

    // Initialize Supabase client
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

    // Get wallet summary using database function
    const { data: walletSummary, error: walletError } = await supabase.rpc(
      'get_educoin_wallet_summary',
      { p_user_id: user.id }
    );

    if (walletError) {
      console.error('Wallet error:', walletError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch wallet', details: walletError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const summary = walletSummary?.[0];

    // Get recent transactions
    const { data: transactions, error: transError } = await supabase
      .from('educoin_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (transError) {
      console.error('Transactions error:', transError);
    }

    // Get redemption history
    const { data: redemptions, error: redemptionError } = await supabase
      .from('educoin_redemptions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (redemptionError) {
      console.error('Redemptions error:', redemptionError);
    }

    return new Response(
      JSON.stringify({
        wallet: {
          balance: summary?.balance || 0,
          lifetime_earned: summary?.lifetime_earned || 0,
          lifetime_redeemed: summary?.lifetime_redeemed || 0,
          monthly_earned: summary?.monthly_earned || 0,
          monthly_remaining: summary?.monthly_remaining || 2000,
          redemptions_this_month: summary?.redemptions_this_month || 0,
          redemptions_remaining: summary?.redemptions_remaining || 3,
          expiring_soon: summary?.expiring_soon || 0
        },
        transactions: transactions || [],
        redemptions: redemptions || [],
        voucher_brands: VOUCHER_BRANDS,
        rules: {
          min_redemption: 500,
          max_redemptions_per_month: 3,
          max_monthly_earning: 2000,
          coin_to_inr_ratio: '100 coins = ₹10',
          coin_expiry_months: 6
        },
        earning_guide: {
          mastery_test: {
            first_attempt: 100,
            second_attempt: 50,
            third_attempt: 25,
            fourth_plus: 10
          },
          streaks: {
            daily_practice: 15,
            three_day_bonus: 45,
            seven_day_bonus: 105,
            thirty_day_bonus: 500
          },
          module_mastery: {
            topic: 75,
            chapter: 200,
            subject: 500
          },
          daily_challenge: {
            completion: 20,
            peak_hour_bonus: 10
          }
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in get-educoin-wallet:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});