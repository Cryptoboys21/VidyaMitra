import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { type, expertId, data } = await req.json();

    console.log(`Processing expert notification: ${type} for expert ${expertId}`);

    // Fetch expert profile with user email
    const { data: expert, error: expertError } = await supabase
      .from('expert_profiles')
      .select(`
        *,
        profiles:user_id (
          email,
          full_name
        )
      `)
      .eq('id', expertId)
      .single();

    if (expertError || !expert) {
      throw new Error('Expert not found');
    }

    const expertName = expert.expert_name || expert.profiles?.full_name || 'Expert';
    const expertEmail = expert.profiles?.email;

    if (!expertEmail) {
      throw new Error('Expert email not found');
    }

    let emailType = '';
    let emailData: any = {};

    switch (type) {
      case 'application_received':
        emailType = 'expert-application-received';
        emailData = {
          expertName,
          specialization: expert.specialization || [],
          applicationDate: new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          }),
        };
        break;

      case 'application_approved':
        emailType = 'expert-application-approved';
        const baseUrl = Deno.env.get('SUPABASE_URL') || '';
        const dashboardUrl = baseUrl.replace('.supabase.co', '') + '/dashboard';
        emailData = {
          expertName,
          specialization: expert.specialization || [],
          loginUrl: `${dashboardUrl}?view=expert-review`,
          tempPassword: data?.tempPassword,
        };
        break;

      case 'review_assigned':
        emailType = 'expert-review-assignment';
        const baseUrlReview = Deno.env.get('SUPABASE_URL') || '';
        const dashboardUrlReview = baseUrlReview.replace('.supabase.co', '') + '/dashboard';
        emailData = {
          expertName,
          reviewCount: data?.reviewCount || 0,
          subjects: data?.subjects || [],
          dashboardUrl: `${dashboardUrlReview}?view=expert-review`,
          priority: data?.priority || 'normal',
        };
        break;

      default:
        throw new Error(`Unknown notification type: ${type}`);
    }

    // Send email via send-email function
    const emailResponse = await supabase.functions.invoke('send-email', {
      body: {
        to: expertEmail,
        type: emailType,
        data: emailData,
      }
    });

    if (emailResponse.error) {
      console.error('Error sending email:', emailResponse.error);
      throw emailResponse.error;
    }

    console.log(`Email sent successfully to ${expertEmail}`);

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Notification sent successfully',
        emailType,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-expert-notifications:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});