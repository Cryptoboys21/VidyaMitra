import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}



serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { name, email, subject, message } = await req.json();

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return new Response(
        JSON.stringify({ error: 'All fields are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: 'Invalid email address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate lengths
    if (name.length > 100 || email.length > 255 || subject.length > 200 || message.length > 2000) {
      return new Response(
        JSON.stringify({ error: 'One or more fields exceed maximum length' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (message.length < 10) {
      return new Response(
        JSON.stringify({ error: 'Message must be at least 10 characters' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user ID if authenticated (optional)
    let userId = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      try {
        const { data: { user } } = await supabase.auth.getUser(
          authHeader.replace('Bearer ', '')
        );
        userId = user?.id || null;
      } catch (error) {
        // Not authenticated - that's OK for contact form
        console.log('Contact form submission from non-authenticated user');
      }
    }

    // Insert contact submission
    const { data: submission, error: insertError } = await supabase
      .from('contact_submissions')
      .insert({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        subject: subject.trim(),
        message: message.trim(),
        user_id: userId,
        status: 'new'
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting contact submission:', insertError);
      throw new Error('Failed to submit contact form');
    }

    console.log(`Contact form submitted: ${submission.id} from ${email}`);

    // Send notification email to support team
    try {
      const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
      if (RESEND_API_KEY) {
        const emailResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'LearnAI Contact <noreply@learnai.com>',
            to: ['support@learnai.com'],
            reply_to: email,
            subject: `[Contact Form] ${escapeHtml(subject)}`,
            html: `
              <h2>New Contact Form Submission</h2>
              <p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
              <p><strong>Subject:</strong> ${escapeHtml(subject)}</p>
              <p><strong>Message:</strong></p>
              <p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
              <hr>
              <p><small>Submission ID: ${submission.id}</small></p>
              <p><small>User ID: ${userId || 'Not authenticated'}</small></p>
              <p><small>Submitted at: ${new Date().toLocaleString()}</small></p>
            `
          }),
        });

        if (!emailResponse.ok) {
          const errorText = await emailResponse.text();
          console.error('Failed to send notification email:', errorText);
        } else {
          console.log('Notification email sent to support team');
        }
      }
    } catch (emailError) {
      // Don't fail the submission if email fails
      console.error('Error sending notification email:', emailError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        submissionId: submission.id,
        message: 'Your message has been received. We\'ll respond within 24 hours.'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in submit-contact-form:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Failed to submit contact form',
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
