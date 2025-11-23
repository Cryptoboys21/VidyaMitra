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
    const { subject, chapterId } = await req.json();
    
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
    const { data: profile } = await supabase
      .from('profiles')
      .select('grade, curriculum_type, state, medium')
      .eq('id', user.id)
      .single();

    // Fetch textbook context if exists
    let textbookContext = null;
    let chapterContext = null;
    let referenceMappingContext = null;

    const { data: textbook } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .eq('processing_status', 'completed')
      .maybeSingle();

    if (textbook) {
      textbookContext = {
        book_title: textbook.book_title,
        publisher: textbook.publisher,
        chapters: textbook.extracted_chapters
      };

      // If specific chapter requested
      if (chapterId && textbook.extracted_chapters) {
        const chapters = Array.isArray(textbook.extracted_chapters) 
          ? textbook.extracted_chapters 
          : [];
        chapterContext = chapters.find((ch: any) => ch.id === chapterId);
      }

      // Fetch reference mapping if exists
      if (textbook.reference_match_id) {
        const { data: referenceTextbook } = await supabase
          .from('curriculum_textbook_references')
          .select('book_title, publisher, curriculum_type, grade_level, chapters')
          .eq('id', textbook.reference_match_id)
          .maybeSingle();

        const { data: chapterMappings } = await supabase
          .from('textbook_chapter_mapping')
          .select('*')
          .eq('textbook_index_id', textbook.id)
          .order('student_chapter_number');

        if (referenceTextbook) {
          referenceMappingContext = {
            reference_curriculum: {
              book_title: referenceTextbook.book_title,
              publisher: referenceTextbook.publisher,
              curriculum_type: referenceTextbook.curriculum_type,
              grade_level: referenceTextbook.grade_level,
              chapters: referenceTextbook.chapters
            },
            mapping_confidence: textbook.mapping_confidence,
            chapter_mappings: chapterMappings || [],
            mapping_notes: textbook.mapping_notes
          };
        }
      }
    }

    // Fetch syllabus context
    const { data: syllabus } = await supabase
      .from('curriculum_syllabus')
      .select('topics')
      .eq('board', profile?.curriculum_type || 'CBSE')
      .eq('grade', profile?.grade || 10)
      .eq('subject', subject)
      .maybeSingle();

    const syllabusContext = syllabus ? syllabus.topics : null;

    return new Response(JSON.stringify({
      profile: {
        grade: profile?.grade || 10,
        board: profile?.curriculum_type || 'CBSE',
        state: profile?.state,
        medium: profile?.medium || 'English'
      },
      textbookContext,
      chapterContext,
      syllabusContext,
      referenceMappingContext
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in get-student-context:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});