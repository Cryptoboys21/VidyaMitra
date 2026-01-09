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

    // Verify user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { subject, imagePath } = await req.json();

    if (!subject || !imagePath) {
      throw new Error('Missing subject or imagePath');
    }

    // Get student profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('grade, curriculum_type')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      throw new Error('Profile not found');
    }

    // Create textbook_indices record (for audit trail)
    const { data: indexRecord, error: indexError } = await supabase
      .from('textbook_indices')
      .insert({
        student_id: user.id,
        subject: subject,
        image_url: imagePath,
        processing_status: 'processing'
      })
      .select()
      .single();

    if (indexError) {
      console.error('Error creating index record:', indexError);
      throw new Error('Failed to create index record');
    }

    // Theatrical delay - the "magic" moment (2.5 seconds)
    await new Promise(resolve => setTimeout(resolve, 2500));

    // Find matching admin reference
    const { data: reference, error: refError } = await supabase
      .from('curriculum_textbook_references')
      .select('*')
      .eq('status', 'published')
      .eq('grade_level', profile.grade?.toString() || '')
      .eq('curriculum_type', profile.curriculum_type || 'CBSE')
      .eq('subject', subject)
      .single();

    if (refError || !reference) {
      // Update index record as failed
      await supabase
        .from('textbook_indices')
        .update({ processing_status: 'failed' })
        .eq('id', indexRecord.id);
      
      throw new Error(`No published reference found for ${subject}`);
    }

    // Update index record with extracted chapters (from reference)
    await supabase
      .from('textbook_indices')
      .update({
        processing_status: 'completed',
        extracted_chapters: reference.chapters
      })
      .eq('id', indexRecord.id);

    // Check if student already has this subject
    const { data: existing } = await supabase
      .from('student_textbooks')
      .select('id')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .eq('is_active', true)
      .single();

    if (existing) {
      throw new Error(`You already have a textbook for ${subject}`);
    }

    // Create student_textbooks linked to reference
    const { data: studentTextbook, error: stError } = await supabase
      .from('student_textbooks')
      .insert({
        student_id: user.id,
        textbook_index_id: indexRecord.id,
        reference_textbook_id: reference.id,
        source_type: 'reference',
        subject: reference.subject,
        total_chapters: reference.total_chapters,
        current_chapter_index: 0,
        completed_chapters: 0,
        is_active: true
      })
      .select()
      .single();

    if (stError) {
      console.error('Error creating student textbook:', stError);
      throw new Error('Failed to create student textbook');
    }

    // Initialize chapter_topic_progress from reference
    const chapters = reference.chapters as any[];
    const progressRecords: any[] = [];

    if (Array.isArray(chapters)) {
      chapters.forEach((chapter: any, chapterIdx: number) => {
        const topics = chapter.topics || [];
        topics.forEach((topic: any, topicIdx: number) => {
          const topicName = typeof topic === 'string' ? topic : topic.name || topic.title || `Topic ${topicIdx + 1}`;
          progressRecords.push({
            student_id: user.id,
            student_textbook_id: studentTextbook.id,
            chapter_index: chapterIdx + 1,
            chapter_title: chapter.title || chapter.name || `Chapter ${chapterIdx + 1}`,
            topic_index: topicIdx + 1,
            topic_name: topicName,
            mastery_status: chapterIdx === 0 && topicIdx === 0 ? 'unlocked' : 'locked',
            mastery_score: 0,
            attempts: 0
          });
        });
      });

      if (progressRecords.length > 0) {
        const { error: progressError } = await supabase
          .from('chapter_topic_progress')
          .insert(progressRecords);

        if (progressError) {
          console.error('Error creating progress records:', progressError);
        }
      }
    }

    // Return "extracted" data (actually from admin reference)
    return new Response(JSON.stringify({
      success: true,
      textbookIndexId: indexRecord.id,
      studentTextbookId: studentTextbook.id,
      extracted: {
        book_title: reference.book_title,
        publisher: reference.publisher,
        total_chapters: reference.total_chapters,
        chapters: reference.chapters
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error in magic-index-upload:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
