import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - no auth header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: authError } = await serviceClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user is a parent, institute_admin, or teacher
    const [{ data: isParent }, { data: isInstituteAdmin }, { data: isTeacher }] = await Promise.all([
      serviceClient.rpc('has_role', { _user_id: user.id, _role: 'parent' }),
      serviceClient.rpc('has_role', { _user_id: user.id, _role: 'institute_admin' }),
      serviceClient.rpc('has_role', { _user_id: user.id, _role: 'teacher' }),
    ]);

    if (!isParent && !isInstituteAdmin && !isTeacher) {
      return new Response(
        JSON.stringify({ error: 'Only parents, teachers, and institute admins can search for users' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { email } = await req.json();
    if (!email || typeof email !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Email is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Search for profile by email
    const { data: foundProfile, error: searchError } = await serviceClient
      .from('profiles')
      .select('id, email, full_name, role')
      .ilike('email', email)
      .single();

    if (searchError || !foundProfile) {
      return new Response(
        JSON.stringify({ error: 'No account found with this email' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For parent/teacher lookups, validate found account is a student
    if ((isParent || isTeacher) && !isInstituteAdmin) {
      const { data: isStudent } = await serviceClient
        .rpc('has_role', { _user_id: foundProfile.id, _role: 'student' });

      if (!isStudent) {
        return new Response(
          JSON.stringify({ error: 'This account is not a student account' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Prevent self-linking
    if (foundProfile.id === user.id) {
      return new Response(
        JSON.stringify({ error: 'You cannot link your own account' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Return user data (both formats for backward compatibility)
    return new Response(
      JSON.stringify({
        user_id: foundProfile.id,
        student: {
          id: foundProfile.id,
          email: foundProfile.email,
          role: foundProfile.role,
          full_name: foundProfile.full_name,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in find-student-by-email:', error);
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
