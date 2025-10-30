/**
 * Textbook Integration Utility
 * Fetches and formats textbook context for AI tutors
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface TextbookChapter {
  chapter_number: number;
  chapter_name: string;
  page_range?: string;
  topics?: string[];
}

interface TextbookContext {
  book_title: string;
  publisher?: string;
  chapters: TextbookChapter[];
  current_chapter?: number;
  total_chapters: number;
}

export async function getTextbookContext(
  studentId: string,
  subject: string,
  supabaseUrl: string,
  supabaseKey: string
): Promise<TextbookContext | null> {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch student's textbook for this subject
    const { data: textbook, error } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('student_id', studentId)
      .eq('subject', subject)
      .eq('processing_status', 'completed')
      .order('uploaded_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !textbook) {
      console.log('No textbook found for student:', studentId, 'subject:', subject);
      return null;
    }

    // Parse extracted chapters
    const extractedChapters = textbook.extracted_chapters as any;
    const chapters: TextbookChapter[] = [];

    if (extractedChapters?.chapters && Array.isArray(extractedChapters.chapters)) {
      extractedChapters.chapters.forEach((ch: any) => {
        chapters.push({
          chapter_number: ch.chapter_number || ch.number,
          chapter_name: ch.chapter_name || ch.name || ch.title,
          page_range: ch.page_range || ch.pages,
          topics: ch.topics || ch.subtopics || []
        });
      });
    }

    // Get current chapter from learning timeline if available
    const { data: timeline } = await supabase
      .from('learning_timeline')
      .select('current_chapter, current_chapter_index, chapters')
      .eq('student_id', studentId)
      .eq('subject', subject)
      .maybeSingle();

    // Extract current chapter number with fallback logic
    let currentChapter = 1;
    if (timeline?.current_chapter) {
      currentChapter = timeline.current_chapter;
    } else if (timeline?.chapters && Array.isArray(timeline.chapters) && timeline.current_chapter_index >= 0) {
      const chapterData = timeline.chapters[timeline.current_chapter_index] as any;
      if (chapterData?.chapter_number) {
        currentChapter = parseInt(String(chapterData.chapter_number));
      } else if (chapterData?.number) {
        currentChapter = parseInt(String(chapterData.number));
      }
    }

    return {
      book_title: textbook.book_title,
      publisher: extractedChapters?.publisher,
      chapters,
      current_chapter: currentChapter,
      total_chapters: chapters.length
    };
  } catch (error) {
    console.error('Error fetching textbook context:', error);
    return null;
  }
}

export function formatTextbookPrompt(context: TextbookContext | null): string {
  if (!context) {
    return '';
  }

  const chapterList = context.chapters
    .map(ch => `Ch ${ch.chapter_number}: ${ch.chapter_name}${ch.page_range ? ` (pages ${ch.page_range})` : ''}`)
    .join('\n');

  const currentChapterInfo = context.chapters.find(ch => ch.chapter_number === context.current_chapter);
  const currentTopics = currentChapterInfo?.topics?.length 
    ? `\nTopics: ${currentChapterInfo.topics.join(', ')}`
    : '';

  return `
TEXTBOOK INTEGRATION:
Student is using: "${context.book_title}"${context.publisher ? ` by ${context.publisher}` : ''}

Current Progress: Chapter ${context.current_chapter} of ${context.total_chapters}${currentTopics}

TEACHING RULES WITH TEXTBOOK:
1. Reference specific chapters: "In Chapter ${context.current_chapter} of your ${context.book_title}..."
2. Mention exercise numbers when relevant: "This is similar to Exercise ${context.current_chapter}.2"
3. Use textbook terminology and notation
4. Connect to textbook examples: "Remember the example from page X?"
5. Suggest textbook practice: "After this, try Exercise ${context.current_chapter}.1, Question 3-5"

Available Chapters:
${chapterList}
`;
}
