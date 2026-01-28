import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TopicWithDetails {
  name: string;
  topic_index: number;
  source: 'reference' | 'extracted' | 'student_extra';
  sub_topics: string[];
  learning_objectives: string[];
  difficulty: string;
  prerequisites: string[];
  estimated_hours: number;
  ai_tutor_function: string | null;
  matched_to_student: boolean;
}

// Calculate similarity between two strings (simple Jaccard similarity on words)
function calculateSimilarity(str1: string, str2: string): number {
  const words1 = new Set(str1.toLowerCase().split(/\s+/).filter(w => w.length > 2));
  const words2 = new Set(str2.toLowerCase().split(/\s+/).filter(w => w.length > 2));
  
  if (words1.size === 0 || words2.size === 0) return 0;
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { studentTextbookId, chapterIndex } = await req.json();

    if (!studentTextbookId || chapterIndex === undefined) {
      return new Response(
        JSON.stringify({ error: 'studentTextbookId and chapterIndex are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Resolving topics for textbook ${studentTextbookId}, chapter ${chapterIndex}`);

    // 1. Get student's textbook with reference_textbook_id
    const { data: studentTextbook, error: textbookError } = await supabase
      .from('student_textbooks')
      .select(`
        id,
        subject,
        reference_textbook_id,
        textbook_indices (
          id,
          extracted_chapters
        )
      `)
      .eq('id', studentTextbookId)
      .single();

    if (textbookError || !studentTextbook) {
      console.error('Failed to fetch student textbook:', textbookError);
      return new Response(
        JSON.stringify({ error: 'Student textbook not found', topics: [], source: 'none' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get extracted chapters from the nested textbook_indices
    const textbookIndex = Array.isArray(studentTextbook.textbook_indices) 
      ? studentTextbook.textbook_indices[0] 
      : studentTextbook.textbook_indices;
    
    const extractedChapters = textbookIndex?.extracted_chapters || [];
    const currentChapter = extractedChapters[chapterIndex];
    
    // Get student-extracted topics for this chapter (may be enriched with reference topics)
    const studentTopics: string[] = (currentChapter?.topics || []).map((t: any) => 
      typeof t === 'string' ? t : t.name || ''
    ).filter(Boolean);
    console.log(`Found ${studentTopics.length} student-extracted topics`);

    let referenceTopics: TopicWithDetails[] = [];
    let aiTutorFunction: string | null = null;
    let referenceTextbookId: string | null = studentTextbook.reference_textbook_id;

    // 2. If we have a reference_textbook_id, fetch topics directly from reference_chapter_topics
    if (referenceTextbookId) {
      console.log(`Fetching topics from reference_chapter_topics for ref ${referenceTextbookId}, chapter ${chapterIndex}`);
      
      const { data: refTopicsData, error: refTopicsError } = await supabase
        .from('reference_chapter_topics')
        .select('*')
        .eq('reference_textbook_id', referenceTextbookId)
        .eq('chapter_index', chapterIndex)
        .order('topic_index', { ascending: true });

      if (!refTopicsError && refTopicsData && refTopicsData.length > 0) {
        console.log(`Found ${refTopicsData.length} reference topics from dedicated table`);
        
        referenceTopics = refTopicsData.map((topic: any) => ({
          name: topic.topic_name,
          topic_index: topic.topic_index,
          source: 'reference' as const,
          sub_topics: topic.sub_topics || [],
          learning_objectives: topic.learning_objectives || [],
          difficulty: topic.difficulty_level || 'medium',
          prerequisites: topic.prerequisite_topics || [],
          estimated_hours: topic.estimated_hours || 1,
          ai_tutor_function: topic.ai_tutor_function,
          matched_to_student: false
        }));
      } else {
        console.log(`No topics in reference_chapter_topics, checking extracted_chapters`);
        
        // Fallback: Check if extracted_chapters has enriched topics
        const chapterTopics = currentChapter?.topics || [];
        if (chapterTopics.length > 0) {
          referenceTopics = chapterTopics.map((topic: any, index: number) => {
            const topicName = typeof topic === 'string' ? topic : topic.name || `Topic ${index + 1}`;
            return {
              name: topicName,
              topic_index: typeof topic === 'object' ? (topic.topic_index ?? index) : index,
              source: 'reference' as const,
              sub_topics: typeof topic === 'object' ? (topic.sub_topics || []) : [],
              learning_objectives: typeof topic === 'object' ? (topic.learning_objectives || []) : [],
              difficulty: typeof topic === 'object' ? (topic.difficulty_level || 'medium') : 'medium',
              prerequisites: [],
              estimated_hours: typeof topic === 'object' ? (topic.estimated_hours || 1) : 1,
              ai_tutor_function: null,
              matched_to_student: false
            };
          });
          console.log(`Using ${referenceTopics.length} topics from enriched extracted_chapters`);
        }
      }

      // Get AI tutor from reference textbook
      const { data: refTextbook } = await supabase
        .from('curriculum_textbook_references')
        .select('ai_tutor_function')
        .eq('id', referenceTextbookId)
        .single();
      
      if (refTextbook?.ai_tutor_function) {
        aiTutorFunction = refTextbook.ai_tutor_function;
      }
    }

    // 4. Merge topics: Priority is reference topics, then add unmatched student topics
    const mergedTopics: TopicWithDetails[] = [];
    const matchedStudentIndices = new Set<number>();

    // First, add all reference topics
    for (const refTopic of referenceTopics) {
      // Try to find matching student topic
      let matchedStudentIndex = -1;
      let bestSimilarity = 0;
      
      studentTopics.forEach((studentTopic, idx) => {
        if (matchedStudentIndices.has(idx)) return;
        const similarity = calculateSimilarity(studentTopic, refTopic.name);
        if (similarity > bestSimilarity && similarity > 0.5) {
          bestSimilarity = similarity;
          matchedStudentIndex = idx;
        }
      });

      if (matchedStudentIndex >= 0) {
        matchedStudentIndices.add(matchedStudentIndex);
        refTopic.matched_to_student = true;
      }

      mergedTopics.push(refTopic);
    }

    // Then add unmatched student topics
    studentTopics.forEach((studentTopic, idx) => {
      if (!matchedStudentIndices.has(idx) && studentTopic.trim()) {
        mergedTopics.push({
          name: studentTopic,
          topic_index: mergedTopics.length,
          source: 'student_extra',
          sub_topics: [],
          learning_objectives: [],
          difficulty: 'medium',
          prerequisites: [],
          estimated_hours: 1,
          ai_tutor_function: null,
          matched_to_student: true
        });
      }
    });

    // If no reference topics found, use student topics directly
    const finalTopics = mergedTopics.length > 0 ? mergedTopics : studentTopics.map((topic, idx) => ({
      name: topic,
      topic_index: idx,
      source: 'extracted' as const,
      sub_topics: [],
      learning_objectives: [],
      difficulty: 'medium',
      prerequisites: [],
      estimated_hours: 1,
      ai_tutor_function: null,
      matched_to_student: true
    }));

    // Determine the source
    let topicSource = 'none';
    if (referenceTopics.length > 0) {
      topicSource = 'reference';
    } else if (studentTopics.length > 0) {
      topicSource = 'extracted';
    }

    // Fallback AI tutor based on subject
    if (!aiTutorFunction) {
      const subject = (studentTextbook.subject || '').toLowerCase();
      const tutorMap: Record<string, string> = {
        'math': 'tutor-math',
        'mathematics': 'tutor-math',
        'physics': 'tutor-physics',
        'chemistry': 'tutor-chemistry',
        'biology': 'tutor-biology',
        'science': 'tutor-science',
        'history': 'tutor-history',
        'geography': 'tutor-geography',
        'economics': 'tutor-economics',
        'english': 'tutor-english',
        'hindi': 'tutor-hindi',
        'computer': 'tutor-computer-science',
        'social': 'tutor-social-science',
        'environment': 'tutor-environmental-studies',
      };

      for (const [key, tutor] of Object.entries(tutorMap)) {
        if (subject.includes(key)) {
          aiTutorFunction = tutor;
          break;
        }
      }

      if (!aiTutorFunction) {
        aiTutorFunction = 'chat-with-tutor';
      }
    }

    console.log(`Returning ${finalTopics.length} topics from source: ${topicSource}, tutor: ${aiTutorFunction}`);

    return new Response(
      JSON.stringify({
        topics: finalTopics,
        source: topicSource,
        ai_tutor: aiTutorFunction,
        chapter_title: currentChapter?.title || currentChapter?.name || `Chapter ${chapterIndex + 1}`,
        reference_textbook_id: referenceTextbookId
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error resolving chapter topics:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage, topics: [], source: 'error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
