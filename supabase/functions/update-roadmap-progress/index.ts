import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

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
    if (!authHeader) throw new Error('No authorization header');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('Unauthorized');

    const { roadmap_id, phase_update, notes } = await req.json();

    console.log('Updating roadmap progress:', { roadmap_id, phase_update });

    // Get current roadmap
    const { data: roadmap, error: fetchError } = await supabase
      .from('upsc_study_roadmap')
      .select('*')
      .eq('id', roadmap_id)
      .eq('student_id', user.id)
      .single();

    if (fetchError || !roadmap) throw new Error('Roadmap not found');

    // Calculate progress percentage based on phase
    const phaseProgress: any = {
      'Foundation': 25,
      'Intermediate': 50,
      'Advanced': 75,
      'Revision': 90,
      'Final Prep': 100,
    };

    const newProgress = phase_update ? phaseProgress[phase_update] || roadmap.syllabus_completion_percentage?.overall || 0 : roadmap.syllabus_completion_percentage?.overall || 0;

    // Update roadmap
    const updateData: any = {
      last_updated: new Date().toISOString(),
    };

    if (phase_update) {
      updateData.current_phase = phase_update;
      updateData.syllabus_completion_percentage = { overall: newProgress };
    }

    const { data: updated, error: updateError } = await supabase
      .from('upsc_study_roadmap')
      .update(updateData)
      .eq('id', roadmap_id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating roadmap:', updateError);
      throw updateError;
    }

    return new Response(JSON.stringify({ roadmap: updated }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in update-roadmap-progress:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});