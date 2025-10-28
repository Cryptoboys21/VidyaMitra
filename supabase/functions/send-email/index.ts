import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@3.4.0";
import React from 'https://esm.sh/react@18.3.1';
import { renderAsync } from 'https://esm.sh/@react-email/components@0.0.22';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.76.1';

import { WelcomeEmail } from './_templates/welcome-email.tsx';
import { ParentDailyReport } from './_templates/parent-daily-report.tsx';
import { SubscriptionConfirmation } from './_templates/subscription-confirmation.tsx';
import { AchievementUnlocked } from './_templates/achievement-unlocked.tsx';
import { FirstQuestionCelebration } from './_templates/first-question-celebration.tsx';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured');
      return new Response(
        JSON.stringify({ 
          error: 'Email service not configured',
          success: false 
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const resend = new Resend(resendApiKey);
    const { type, to, userId, ...templateData } = await req.json();

    console.log(`Sending ${type} email to ${to}`);

    let html: string;
    let subject: string;

    // Render appropriate template based on type
    switch (type) {
      case 'welcome':
        subject = 'Welcome to LearnAI - Start Your Learning Journey!';
        html = await renderAsync(
          React.createElement(WelcomeEmail, {
            userName: templateData.userName,
            userEmail: to,
          })
        );
        break;

      case 'parent-daily-report':
        subject = `${templateData.studentName}'s Daily Learning Report - ${templateData.date}`;
        html = await renderAsync(
          React.createElement(ParentDailyReport, templateData)
        );
        break;

      case 'subscription-confirmation':
        subject = `Payment Successful - Welcome to ${templateData.planName}!`;
        html = await renderAsync(
          React.createElement(SubscriptionConfirmation, templateData)
        );
        break;

      case 'achievement-unlocked':
        subject = `🎉 Achievement Unlocked: ${templateData.achievementTitle}`;
        html = await renderAsync(
          React.createElement(AchievementUnlocked, templateData)
        );
        break;

      case 'first-question':
        subject = '🎉 You Asked Your First Question on LearnAI!';
        html = await renderAsync(
          React.createElement(FirstQuestionCelebration, templateData)
        );
        break;

      default:
        // Fallback to custom HTML if provided
        html = templateData.html || '';
        subject = templateData.subject || 'Message from LearnAI';
    }

    // Send email via Resend
    const emailResponse = await resend.emails.send({
      from: 'LearnAI <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
    });

    if (emailResponse.error) {
      console.error('Resend error:', emailResponse.error);
      
      // Log failed email
      await supabase.from('email_logs').insert({
        user_id: userId || null,
        email_type: type,
        recipient: to,
        subject,
        status: 'failed',
        error_message: emailResponse.error.message,
      });

      throw emailResponse.error;
    }

    console.log('Email sent successfully:', emailResponse.data);

    // Log successful email
    await supabase.from('email_logs').insert({
      user_id: userId || null,
      email_type: type,
      recipient: to,
      subject,
      status: 'sent',
      sent_at: new Date().toISOString(),
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Email sent successfully',
        id: emailResponse.data?.id
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending email:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Failed to send email',
        success: false
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});