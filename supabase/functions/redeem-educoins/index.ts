import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface VoucherBrand {
  name: string;
  minAmount: number;
  maxAmount: number;
}

interface VoucherCategory {
  [key: string]: VoucherBrand;
}

interface VoucherBrands {
  [key: string]: VoucherCategory;
}

// Supported voucher brands
const VOUCHER_BRANDS: VoucherBrands = {
  shopping: {
    amazon: { name: 'Amazon', minAmount: 500, maxAmount: 2000 },
    flipkart: { name: 'Flipkart', minAmount: 500, maxAmount: 2000 },
    myntra: { name: 'Myntra', minAmount: 500, maxAmount: 1500 },
    nykaa: { name: 'Nykaa', minAmount: 500, maxAmount: 1500 },
  },
  food: {
    zomato: { name: 'Zomato', minAmount: 500, maxAmount: 1500 },
    swiggy: { name: 'Swiggy', minAmount: 500, maxAmount: 1500 },
    zepto: { name: 'Zepto', minAmount: 500, maxAmount: 1000 },
    blinkit: { name: 'Blinkit', minAmount: 500, maxAmount: 1000 },
  },
  telecom: {
    airtel: { name: 'Airtel', minAmount: 500, maxAmount: 1000 },
    jio: { name: 'Jio', minAmount: 500, maxAmount: 1000 },
    vi: { name: 'Vi', minAmount: 500, maxAmount: 1000 },
  },
  entertainment: {
    netflix: { name: 'Netflix', minAmount: 500, maxAmount: 2000 },
    spotify: { name: 'Spotify', minAmount: 500, maxAmount: 1000 },
    bookmyshow: { name: 'BookMyShow', minAmount: 500, maxAmount: 1500 },
  },
  other: {
    decathlon: { name: 'Decathlon', minAmount: 500, maxAmount: 2000 },
    bigbazaar: { name: 'Big Bazaar', minAmount: 500, maxAmount: 1500 },
    croma: { name: 'Croma', minAmount: 500, maxAmount: 2000 },
  }
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // GET endpoint to fetch available vouchers
  if (req.method === 'GET') {
    return new Response(
      JSON.stringify({
        voucher_brands: VOUCHER_BRANDS,
        rules: {
          min_redemption: 500,
          max_redemptions_per_month: 3,
          coin_to_inr_ratio: '100 coins = ₹10',
          coin_expiry: '6 months from earning date',
          max_monthly_earning: 2000
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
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
      voucher_brand,   // e.g., 'amazon', 'zomato'
      voucher_category, // e.g., 'shopping', 'food'
      coins_amount      // Amount of coins to redeem
    } = body;

    // Validate required fields
    if (!voucher_brand || !voucher_category || !coins_amount) {
      return new Response(
        JSON.stringify({ error: 'voucher_brand, voucher_category, and coins_amount are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate category
    const category = VOUCHER_BRANDS[voucher_category];
    if (!category) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid voucher_category',
          valid_categories: Object.keys(VOUCHER_BRANDS)
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate brand
    const brand = category[voucher_brand];
    if (!brand) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid voucher_brand for category',
          valid_brands: Object.keys(category)
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate amount range
    if (coins_amount < brand.minAmount) {
      return new Response(
        JSON.stringify({ 
          error: `Minimum redemption for ${brand.name} is ${brand.minAmount} EduCoins`,
          min_amount: brand.minAmount
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (coins_amount > brand.maxAmount) {
      return new Response(
        JSON.stringify({ 
          error: `Maximum redemption for ${brand.name} is ${brand.maxAmount} EduCoins`,
          max_amount: brand.maxAmount
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Coins must be in multiples of 100
    if (coins_amount % 100 !== 0) {
      return new Response(
        JSON.stringify({ error: 'coins_amount must be in multiples of 100' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Redeem coins using atomic database function
    const { data: redeemResult, error: redeemError } = await supabase.rpc('redeem_educoins', {
      p_user_id: user.id,
      p_coins_amount: coins_amount,
      p_voucher_brand: brand.name,
      p_voucher_category: voucher_category
    });

    if (redeemError) {
      console.error('Redeem error:', redeemError);
      return new Response(
        JSON.stringify({ error: 'Failed to redeem coins', details: redeemError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = redeemResult?.[0];

    if (!result?.success) {
      return new Response(
        JSON.stringify({
          success: false,
          error: result?.error_message || 'Redemption failed',
          current_balance: result?.new_balance || 0,
          redemptions_this_month: result?.redemptions_this_month || 0
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`User ${user.id} redeemed ${coins_amount} EduCoins for ${brand.name} voucher worth ₹${result.voucher_value_inr}`);

    return new Response(
      JSON.stringify({
        success: true,
        redemption_id: result.redemption_id,
        voucher_brand: brand.name,
        voucher_category: voucher_category,
        coins_spent: coins_amount,
        voucher_value_inr: result.voucher_value_inr,
        new_balance: result.new_balance,
        redemptions_this_month: result.redemptions_this_month,
        message: `Your ${brand.name} voucher worth ₹${result.voucher_value_inr} will be delivered to your registered email within 24-48 hours.`
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in redeem-educoins:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});