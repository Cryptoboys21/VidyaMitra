import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";
import { createHmac } from "https://deno.land/std@0.177.0/node/crypto.ts";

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
    const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpayKeySecret) {
      throw new Error('Razorpay secret not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = await req.json();

    // Get user from JWT
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    console.log(`Verifying payment for user ${user.id}, order: ${razorpay_order_id}`);

    // Verify signature
    const generatedSignature = createHmac('sha256', razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      console.error('Signature mismatch');
      throw new Error('Invalid payment signature');
    }

    console.log('Payment signature verified successfully');

    // Update payment record
    const { error: paymentUpdateError } = await supabase
      .from('payments')
      .update({
        status: 'completed',
        gateway_payment_id: razorpay_payment_id,
      })
      .eq('gateway_order_id', razorpay_order_id);

    if (paymentUpdateError) {
      console.error('Error updating payment:', paymentUpdateError);
    }

    // Map plan IDs to question limits
    const planLimits: Record<string, number> = {
      basic: 50,
      pro: 200,
      premium: 10000, // Effectively unlimited
    };

    // Update or create subscription
    const { data: existingSub } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    const subscriptionData = {
      user_id: user.id,
      plan_type: planId,
      status: 'active',
      questions_limit: planLimits[planId] || 50,
      questions_used: 0,
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      reset_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    };

    if (existingSub) {
      const { error: subError } = await supabase
        .from('subscriptions')
        .update(subscriptionData)
        .eq('id', existingSub.id);

      if (subError) throw subError;
    } else {
      const { error: subError } = await supabase
        .from('subscriptions')
        .insert(subscriptionData);

      if (subError) throw subError;
    }

    // Link payment to subscription
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (subscription) {
      await supabase
        .from('payments')
        .update({ subscription_id: subscription.id })
        .eq('gateway_order_id', razorpay_order_id);
    }

    console.log('Subscription activated successfully');

    return new Response(
      JSON.stringify({ success: true, message: 'Payment verified and subscription activated' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error verifying payment:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
