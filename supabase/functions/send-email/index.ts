import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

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

    const { to, subject, html, type } = await req.json();

    console.log(`Sending ${type} email to ${to}`);

    // Note: This is a placeholder. To actually send emails, you need to:
    // 1. Add RESEND_API_KEY or SENDGRID_API_KEY secret
    // 2. Integrate with email provider
    // For now, we'll just log the email

    // TODO: Integrate with Resend or SendGrid
    // const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
    // await resend.emails.send({ from: 'LearnAI <noreply@learnai.app>', to, subject, html });

    console.log('Email content:', { to, subject, type });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Email queued (integration pending)',
        note: 'Add RESEND_API_KEY secret to enable actual email sending'
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending email:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});