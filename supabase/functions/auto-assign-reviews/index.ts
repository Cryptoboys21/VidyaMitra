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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace('Bearer ', '');
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claims?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: isAdmin } = await supabase.rpc('has_role', {
      _user_id: claims.claims.sub, _role: 'admin',
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin only' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get all pending reviews that need assignment
    const { data: pendingReviews, error: reviewsError } = await supabase
      .from('ai_evaluation_review_queue')
      .select('*')
      .eq('review_status', 'pending')
      .is('assigned_to', null)
      .order('priority', { ascending: false })
      .limit(100);

    if (reviewsError) throw reviewsError;
    
    if (!pendingReviews || pendingReviews.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No pending reviews to assign', assigned: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all verified experts
    const { data: experts, error: expertsError } = await supabase
      .from('expert_profiles')
      .select('*')
      .eq('verification_status', 'verified');

    if (expertsError) throw expertsError;

    if (!experts || experts.length === 0) {
      return new Response(
        JSON.stringify({ 
          message: 'No verified experts available for assignment',
          pending_reviews: pendingReviews.length 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let assignedCount = 0;
    const assignments = [];

    // Assign reviews to experts based on specialization and workload
    for (const review of pendingReviews) {
      // Find experts with matching specialization
      const matchingExperts = experts.filter(expert =>
        expert.specialization.some((spec: string) => 
          review.subject.toLowerCase().includes(spec.toLowerCase()) ||
          spec.toLowerCase().includes(review.subject.toLowerCase())
        )
      );

      if (matchingExperts.length === 0) {
        console.log(`No matching expert found for subject: ${review.subject}`);
        continue;
      }

      // Sort by workload (least reviews first) and accuracy
      matchingExperts.sort((a, b) => {
        const workloadDiff = (a.total_reviews_completed || 0) - (b.total_reviews_completed || 0);
        if (workloadDiff !== 0) return workloadDiff;
        return (b.accuracy_rating || 0) - (a.accuracy_rating || 0);
      });

      // Assign to expert with least workload
      const selectedExpert = matchingExperts[0];

      const { error: assignError } = await supabase
        .from('ai_evaluation_review_queue')
        .update({
          assigned_to: selectedExpert.id,
          assigned_at: new Date().toISOString(),
          review_status: 'in_review'
        })
        .eq('id', review.id);

      if (assignError) {
        console.error(`Error assigning review ${review.id}:`, assignError);
        continue;
      }

      assignedCount++;
      assignments.push({
        review_id: review.id,
        expert_id: selectedExpert.id,
        expert_name: selectedExpert.expert_name,
        subject: review.subject
      });

      // Send notification to expert (optional)
      try {
        await supabase.functions.invoke('send-email', {
          body: {
            to: selectedExpert.user_id, // Assumes user_id contains email
            subject: 'New Review Assigned',
            html: `
              <h2>New Evaluation Review Assigned</h2>
              <p>A new ${review.subject} evaluation has been assigned to you for review.</p>
              <p><strong>Priority:</strong> ${review.priority}</p>
              <p><strong>Topic:</strong> ${review.topic}</p>
              <p>Please log in to the Expert Review Dashboard to complete the review.</p>
            `
          }
        });
      } catch (emailError) {
        console.error('Error sending notification email:', emailError);
        // Don't fail the assignment if email fails
      }
    }

    console.log(`Successfully assigned ${assignedCount} reviews`);

    return new Response(
      JSON.stringify({
        success: true,
        assigned: assignedCount,
        total_pending: pendingReviews.length,
        assignments
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in auto-assign-reviews:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
