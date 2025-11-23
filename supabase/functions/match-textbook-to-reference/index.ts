import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MatchRequest {
  textbookIndexId: string;
  curriculumType: string;
  gradeLevel: string;
  subject: string;
  state?: string;
}

interface ReferenceMatch {
  reference_id: string;
  book_title: string;
  publisher: string | null;
  confidence_score: number;
  match_reason: string;
  chapter_overlap_percentage: number;
  total_chapters: number;
  is_official: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { textbookIndexId, curriculumType, gradeLevel, subject, state }: MatchRequest = await req.json();

    console.log(`[match-textbook-to-reference] Processing request for textbook ${textbookIndexId}`);

    // 1. Fetch student's textbook data
    const { data: studentTextbook, error: textbookError } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('id', textbookIndexId)
      .single();

    if (textbookError || !studentTextbook) {
      console.error('[match-textbook-to-reference] Failed to fetch student textbook:', textbookError);
      throw new Error('Student textbook not found');
    }

    const studentChapters = studentTextbook.extracted_chapters || [];
    const studentBookTitle = studentTextbook.book_title || '';
    const studentPublisher = studentTextbook.publisher || '';

    console.log(`[match-textbook-to-reference] Student textbook: "${studentBookTitle}" by ${studentPublisher}, ${studentChapters.length} chapters`);

    // 2. Fetch potential reference textbooks
    const { data: references, error: referencesError } = await supabase
      .rpc('get_available_references', {
        p_curriculum_type: curriculumType,
        p_grade_level: gradeLevel,
        p_subject: subject,
        p_state: state || null
      });

    if (referencesError) {
      console.error('[match-textbook-to-reference] Failed to fetch references:', referencesError);
      throw new Error('Failed to fetch reference textbooks');
    }

    if (!references || references.length === 0) {
      console.log('[match-textbook-to-reference] No reference textbooks found for this curriculum/grade/subject');
      return new Response(
        JSON.stringify({ 
          matches: [],
          message: 'No reference textbooks available for this curriculum combination'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[match-textbook-to-reference] Found ${references.length} potential reference textbooks`);

    // 3. Calculate match scores for each reference
    const matches: ReferenceMatch[] = [];

    for (const ref of references) {
      // Fetch full reference data including chapters
      const { data: fullRef, error: fullRefError } = await supabase
        .from('curriculum_textbook_references')
        .select('*')
        .eq('id', ref.id)
        .single();

      if (fullRefError || !fullRef) {
        console.warn(`[match-textbook-to-reference] Could not fetch full data for reference ${ref.id}`);
        continue;
      }

      const referenceChapters = fullRef.chapters || [];

      // Calculate similarity scores
      let titleSimilarity = 0;
      let publisherMatch = 0;
      let chapterCountSimilarity = 0;
      let chapterOverlap = 0;

      // Book title similarity (using database function)
      if (studentBookTitle && fullRef.book_title) {
        const { data: titleSimData } = await supabase
          .rpc('calculate_similarity', {
            text1: studentBookTitle,
            text2: fullRef.book_title
          });
        titleSimilarity = titleSimData || 0;
      }

      // Publisher exact match (boolean)
      if (studentPublisher && fullRef.publisher) {
        publisherMatch = studentPublisher.toLowerCase() === fullRef.publisher.toLowerCase() ? 100 : 0;
      }

      // Chapter count similarity
      if (studentChapters.length > 0 && referenceChapters.length > 0) {
        const countDiff = Math.abs(studentChapters.length - referenceChapters.length);
        const maxCount = Math.max(studentChapters.length, referenceChapters.length);
        chapterCountSimilarity = ((maxCount - countDiff) / maxCount) * 100;
      }

      // Chapter content overlap (compare titles)
      let matchingChapters = 0;
      if (studentChapters.length > 0 && referenceChapters.length > 0) {
        for (const studentChap of studentChapters) {
          const studentTitle = studentChap.title?.toLowerCase() || '';
          for (const refChap of referenceChapters) {
            const refTitle = refChap.title?.toLowerCase() || '';
            
            // Simple substring matching for chapter titles
            if (studentTitle && refTitle && (
              studentTitle.includes(refTitle) || 
              refTitle.includes(studentTitle) ||
              studentTitle === refTitle
            )) {
              matchingChapters++;
              break;
            }
          }
        }
        chapterOverlap = (matchingChapters / studentChapters.length) * 100;
      }

      // Calculate weighted confidence score
      const confidenceScore = (
        (titleSimilarity * 0.4) +           // 40% weight on title match
        (publisherMatch * 0.2) +            // 20% weight on publisher
        (chapterCountSimilarity * 0.2) +    // 20% weight on chapter count
        (chapterOverlap * 0.2)              // 20% weight on content overlap
      );

      // Generate match reason
      let matchReason = '';
      if (titleSimilarity > 80) {
        matchReason = 'Exact or near-exact title match';
      } else if (publisherMatch === 100 && titleSimilarity > 50) {
        matchReason = 'Same publisher with similar title';
      } else if (chapterOverlap > 70) {
        matchReason = 'High chapter content overlap';
      } else if (chapterCountSimilarity > 80) {
        matchReason = 'Similar structure and chapter count';
      } else {
        matchReason = 'Partial match based on available data';
      }

      if (fullRef.is_official) {
        matchReason += ' (Official textbook)';
      }

      matches.push({
        reference_id: fullRef.id,
        book_title: fullRef.book_title,
        publisher: fullRef.publisher,
        confidence_score: Math.round(confidenceScore * 100) / 100, // Round to 2 decimals
        match_reason: matchReason,
        chapter_overlap_percentage: Math.round(chapterOverlap * 100) / 100,
        total_chapters: referenceChapters.length,
        is_official: fullRef.is_official
      });

      console.log(`[match-textbook-to-reference] Reference "${fullRef.book_title}": ${confidenceScore.toFixed(2)}% confidence`);
    }

    // Sort by confidence score (descending) and return top 5
    matches.sort((a, b) => b.confidence_score - a.confidence_score);
    const topMatches = matches.slice(0, 5);

    console.log(`[match-textbook-to-reference] Returning ${topMatches.length} top matches`);

    return new Response(
      JSON.stringify({ 
        matches: topMatches,
        total_references_checked: references.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[match-textbook-to-reference] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});