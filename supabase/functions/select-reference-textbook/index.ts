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
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { referenceId } = await req.json();

    if (!referenceId) {
      throw new Error('Reference ID is required');
    }

    // Get the reference textbook
    const { data: reference, error: refError } = await supabase
      .from('curriculum_textbook_references')
      .select('*')
      .eq('id', referenceId)
      .eq('status', 'published')
      .single();

    if (refError || !reference) {
      throw new Error('Reference textbook not found or not published');
    }

    // Check if student already has this subject
    const { data: existing, error: existingError } = await supabase
      .from('student_textbooks')
      .select('id')
      .eq('student_id', user.id)
      .eq('subject', reference.subject)
      .eq('is_active', true)
      .single();

    if (existing) {
      throw new Error(`You already have a textbook for ${reference.subject}. Please remove it first.`);
    }

    // Create student_textbooks record with reference link
    const { data: studentTextbook, error: insertError } = await supabase
      .from('student_textbooks')
      .insert({
        student_id: user.id,
        reference_textbook_id: referenceId,
        source_type: 'reference',
        textbook_index_id: null, // No uploaded index for reference-based textbooks
        subject: reference.subject,
        total_chapters: reference.total_chapters,
        completed_chapters: 0,
        current_chapter_index: 0
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating student textbook:', insertError);
      throw new Error('Failed to add textbook');
    }

    // Initialize chapter_topic_progress from reference chapters
    const chapters = reference.chapters || [];
    const progressRecords: any[] = [];

    // FIX: First topic of EACH chapter is now unlocked (not just first chapter)
    chapters.forEach((chapter: any, chapterIndex: number) => {
      const chapterTitle = chapter.name || chapter.title || `Chapter ${chapterIndex + 1}`;
      const topics = chapter.topics || [];

      topics.forEach((topic: any, topicIndex: number) => {
        const topicName = typeof topic === 'string' ? topic : topic.name || topic.title || `Topic ${topicIndex + 1}`;
        
        progressRecords.push({
          student_id: user.id,
          student_textbook_id: studentTextbook.id,
          chapter_index: chapterIndex,
          chapter_title: chapterTitle,
          topic_index: topicIndex,
          topic_name: topicName,
          // First topic of EACH chapter is unlocked; rest are locked
          mastery_status: topicIndex === 0 ? 'unlocked' : 'locked'
        });
      });
    });

    if (progressRecords.length > 0) {
      const { error: progressError } = await supabase
        .from('chapter_topic_progress')
        .insert(progressRecords);

      if (progressError) {
        console.error('Error creating progress records:', progressError);
        // Don't throw - the textbook was created, just progress tracking may not work
      }
    }

    return new Response(JSON.stringify({
      success: true,
      textbook: {
        id: studentTextbook.id,
        subject: reference.subject,
        book_title: reference.book_title,
        total_chapters: reference.total_chapters,
        topics_initialized: progressRecords.length
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error in select-reference-textbook:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
