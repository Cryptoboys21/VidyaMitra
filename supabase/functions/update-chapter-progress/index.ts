import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Starting update-chapter-progress handler');

    // Authenticate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header');
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError) {
      console.error('Auth error:', authError);
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!user) {
      console.error('No user found');
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('User authenticated:', user.id);

    const { textbook_index_id, new_chapter_number, subject } = await req.json();

    console.log('Update chapter progress request:', {
      textbook_index_id,
      new_chapter_number,
      subject,
      user_id: user.id
    });

    if (!textbook_index_id || !new_chapter_number || !subject) {
      return new Response(JSON.stringify({ 
        error: 'Missing required fields: textbook_index_id, new_chapter_number, subject' 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get the learning timeline
    const { data: timeline, error: timelineError } = await supabase
      .from('learning_timeline')
      .select('*')
      .eq('student_id', user.id)
      .eq('textbook_index_id', textbook_index_id)
      .eq('subject', subject)
      .maybeSingle();

    console.log('Timeline query result:', {
      found: !!timeline,
      error: timelineError,
      timelineId: timeline?.id
    });

    if (timelineError || !timeline) {
      console.error('Timeline not found:', { timelineError, userId: user.id, textbookIndexId: textbook_index_id, subject });
      return new Response(JSON.stringify({ 
        error: 'Learning timeline not found' 
      }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate chapter exists in timeline
    const chapters = timeline.chapters as any[];
    const newChapterIndex = chapters.findIndex((ch: any) => {
      const chNum = ch.chapter_number || ch.number;
      return parseInt(String(chNum)) === new_chapter_number;
    });

    if (newChapterIndex === -1) {
      return new Response(JSON.stringify({ 
        error: `Chapter ${new_chapter_number} not found in timeline` 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Update learning timeline
    const { error: updateError } = await supabase
      .from('learning_timeline')
      .update({
        current_chapter: new_chapter_number,
        current_chapter_index: newChapterIndex,
        updated_at: new Date().toISOString(),
      })
      .eq('id', timeline.id);

    if (updateError) {
      console.error('Error updating timeline:', updateError);
      return new Response(JSON.stringify({ error: 'Failed to update progress' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Update learning_paths to track topic progression
    const currentChapterData = chapters[newChapterIndex];
    const chapterName = currentChapterData?.title || currentChapterData?.chapter_name || currentChapterData?.name;

    const { data: learningPath } = await supabase
      .from('learning_paths')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .maybeSingle();

    if (learningPath) {
      // Add chapter to topics_in_progress if not already there
      const topicsInProgress = learningPath.topics_in_progress || [];
      if (!topicsInProgress.includes(chapterName)) {
        await supabase
          .from('learning_paths')
          .update({
            current_topic: chapterName,
            topics_in_progress: [...topicsInProgress, chapterName],
            last_activity_at: new Date().toISOString(),
          })
          .eq('id', learningPath.id);
      }
    }

    console.log(`Updated chapter progress for user ${user.id}: Chapter ${new_chapter_number}`);

    return new Response(JSON.stringify({ 
      success: true,
      current_chapter: new_chapter_number,
      chapter_name: chapterName,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in update-chapter-progress:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
