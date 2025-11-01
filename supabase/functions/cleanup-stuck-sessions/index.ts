import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

    console.log('Starting cleanup of stuck sessions...');

    // 1. Clean up abandoned mastery test sessions (stuck in_progress > 2 hours)
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    
    const { data: stuckTests, error: testsError } = await supabase
      .from('mastery_test_sessions')
      .select('id, student_id, topic, created_at')
      .eq('status', 'in_progress')
      .lt('created_at', twoHoursAgo);

    if (testsError) {
      console.error('Error fetching stuck test sessions:', testsError);
    } else if (stuckTests && stuckTests.length > 0) {
      console.log(`Found ${stuckTests.length} stuck test sessions`);
      
      const { error: updateError } = await supabase
        .from('mastery_test_sessions')
        .update({ 
          status: 'abandoned',
          completed_at: new Date().toISOString()
        })
        .in('id', stuckTests.map(s => s.id));

      if (updateError) {
        console.error('Error updating stuck test sessions:', updateError);
      } else {
        console.log(`Marked ${stuckTests.length} test sessions as abandoned`);
      }
    }

    // 2. Archive teaching sessions with very large message arrays (> 150 messages)
    const { data: largeSessions, error: sessionsError } = await supabase
      .from('teaching_sessions')
      .select('id, student_id, subject, messages')
      .eq('is_active', true);

    if (sessionsError) {
      console.error('Error fetching teaching sessions:', sessionsError);
    } else if (largeSessions) {
      let archivedCount = 0;
      
      for (const session of largeSessions) {
        const messages = session.messages as any[];
        if (messages && messages.length > 150) {
          // Mark as inactive to prevent further bloat
          const { error: updateError } = await supabase
            .from('teaching_sessions')
            .update({ 
              is_active: false,
              completed_at: new Date().toISOString()
            })
            .eq('id', session.id);

          if (!updateError) {
            archivedCount++;
            console.log(`Archived session ${session.id} with ${messages.length} messages`);
          }
        }
      }
      
      if (archivedCount > 0) {
        console.log(`Archived ${archivedCount} large teaching sessions`);
      }
    }

    // 3. Close very old active sessions (> 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    const { data: oldSessions, error: oldError } = await supabase
      .from('teaching_sessions')
      .select('id')
      .eq('is_active', true)
      .lt('started_at', oneDayAgo);

    if (oldError) {
      console.error('Error fetching old sessions:', oldError);
    } else if (oldSessions && oldSessions.length > 0) {
      const { error: closeError } = await supabase
        .from('teaching_sessions')
        .update({ 
          is_active: false,
          completed_at: new Date().toISOString()
        })
        .in('id', oldSessions.map(s => s.id));

      if (closeError) {
        console.error('Error closing old sessions:', closeError);
      } else {
        console.log(`Closed ${oldSessions.length} old teaching sessions`);
      }
    }

    const summary = {
      success: true,
      stuckTestsCleaned: stuckTests?.length || 0,
      largeSessionsArchived: largeSessions?.filter(s => (s.messages as any[])?.length > 150).length || 0,
      oldSessionsClosed: oldSessions?.length || 0,
      timestamp: new Date().toISOString()
    };

    console.log('Cleanup completed:', summary);

    return new Response(
      JSON.stringify(summary),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in cleanup-stuck-sessions:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
