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

    // Get student's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('grade, curriculum_type, state, education_level')
      .eq('id', user.id)
      .single();

    if (profileError) {
      throw new Error('Profile not found');
    }

    // Get published references matching student's grade and board
    const gradeLevel = profile.grade?.toString() || '';
    const curriculumType = profile.curriculum_type || 'CBSE';

    const { data: references, error: refError } = await supabase
      .from('curriculum_textbook_references')
      .select(`
        id,
        subject,
        book_title,
        publisher,
        total_chapters,
        chapters,
        ai_tutor_function,
        topics_complete
      `)
      .eq('status', 'published')
      .eq('grade_level', gradeLevel)
      .eq('curriculum_type', curriculumType);

    if (refError) {
      console.error('Error fetching references:', refError);
    }

    // Count topics per reference
    const referencesWithTopicCount = (references || []).map(ref => {
      let topicsCount = 0;
      if (Array.isArray(ref.chapters)) {
        ref.chapters.forEach((chapter: any) => {
          if (Array.isArray(chapter.topics)) {
            topicsCount += chapter.topics.length;
          }
        });
      }
      return {
        id: ref.id,
        subject: ref.subject,
        book_title: ref.book_title,
        publisher: ref.publisher,
        total_chapters: ref.total_chapters,
        topics_count: topicsCount,
        has_topics: topicsCount > 0,
        ai_tutor_function: ref.ai_tutor_function
      };
    });

    // Get subjects that have references
    const subjectsWithReferences = referencesWithTopicCount.map(r => r.subject);

    // Generic subjects list
    const allSubjects = [
      'Math', 'Physics', 'Chemistry', 'Biology', 'English', 'Hindi',
      'History', 'Geography', 'Economics', 'Computer Science', 
      'Accountancy', 'Business Studies', 'Social Science',
      'Environmental Studies', 'General Knowledge', 'Art Concepts'
    ];

    // Subjects without references
    const genericSubjects = allSubjects.filter(s => !subjectsWithReferences.includes(s));

    return new Response(JSON.stringify({
      success: true,
      student: {
        grade: profile.grade,
        board: profile.curriculum_type,
        state: profile.state,
        education_level: profile.education_level
      },
      availableReferences: referencesWithTopicCount,
      genericSubjects: genericSubjects
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Error in get-available-references:', error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
