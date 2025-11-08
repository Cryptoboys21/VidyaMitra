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
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ error: 'Unauthorized - no auth header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract JWT token
    const token = authHeader.replace('Bearer ', '');
    
    // Create service role client to verify token and query profiles
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // Verify token and get user
    const { data: { user }, error: authError } = await serviceClient.auth.getUser(token);
    if (authError || !user) {
      console.error('Token verification failed:', authError?.message);
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Authenticated user:', user.id);

    // Verify the requester is a parent using secure has_role function
    const { data: isParent, error: roleError } = await serviceClient
      .rpc('has_role', { 
        _user_id: user.id, 
        _role: 'parent' 
      });

    if (roleError) {
      console.error('Error checking parent role:', roleError);
      return new Response(
        JSON.stringify({ error: 'Failed to verify user role' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!isParent) {
      console.error('User is not a parent. User ID:', user.id);
      return new Response(
        JSON.stringify({ error: 'Only parents can search for students' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Parent verified:', user.id);

    // Get the email to search for
    const { email } = await req.json();
    if (!email || typeof email !== 'string') {
      console.error('Invalid email provided');
      return new Response(
        JSON.stringify({ error: 'Email is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Searching for student with email:', email);

    // Search for student profile (bypasses RLS with service role)
    const { data: studentProfile, error: searchError } = await serviceClient
      .from('profiles')
      .select('id, email, full_name')
      .ilike('email', email)
      .single();

    if (searchError || !studentProfile) {
      console.log('Student not found:', email);
      return new Response(
        JSON.stringify({ error: 'No account found with this email' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate the found account is a student using secure has_role function
    const { data: isStudent, error: studentRoleError } = await serviceClient
      .rpc('has_role', { 
        _user_id: studentProfile.id, 
        _role: 'student' 
      });

    if (studentRoleError) {
      console.error('Error checking student role:', studentRoleError);
      return new Response(
        JSON.stringify({ error: 'Failed to verify account type' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!isStudent) {
      console.error('Found account is not a student. User ID:', studentProfile.id);
      return new Response(
        JSON.stringify({ error: 'This account is not a student account' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prevent self-linking
    if (studentProfile.id === user.id) {
      return new Response(
        JSON.stringify({ error: 'You cannot link your own account' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Return minimal student data
    return new Response(
      JSON.stringify({
        student: {
          id: studentProfile.id,
          email: studentProfile.email,
          role: 'student', // Already validated above
          full_name: studentProfile.full_name,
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
