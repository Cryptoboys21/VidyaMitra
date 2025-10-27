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
    const { subject } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch student profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('grade, curriculum_type')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return new Response(JSON.stringify({ error: 'Profile not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch syllabus from curriculum_syllabus table
    const { data: syllabus, error: syllabusError } = await supabase
      .from('curriculum_syllabus')
      .select('*')
      .eq('board', profile.curriculum_type || 'CBSE')
      .eq('grade', profile.grade)
      .eq('subject', subject)
      .single();

    if (syllabusError) {
      console.log('No syllabus found, returning generic structure');
      // Return generic syllabus structure if not found
      return new Response(JSON.stringify({
        board: profile.curriculum_type || 'CBSE',
        grade: profile.grade,
        subject: subject,
        topics: [],
        message: 'Syllabus not yet populated for this board/grade/subject combination'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      board: syllabus.board,
      grade: syllabus.grade,
      subject: syllabus.subject,
      topics: syllabus.topics
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in get-student-syllabus:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});