import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, userEmail, userName, subject, questionPreview } = await req.json();

    console.log(`Sending first question celebration email to ${userEmail}`);

    // Send first question celebration email
    const { error } = await supabase.functions.invoke('send-email', {
      body: {
        type: 'first-question',
        to: userEmail,
        userId,
        userName,
        subject,
        questionPreview,
      }
    });

    if (error) {
      console.error('Error sending first question email:', error);
      throw error;
    }

    console.log('First question celebration email sent successfully');

    return new Response(
      JSON.stringify({ success: true, message: 'First question email sent' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in send-first-question-email:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Failed to send first question email',
        success: false
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
