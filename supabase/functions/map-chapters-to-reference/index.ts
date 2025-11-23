import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MapRequest {
  textbookIndexId: string;
  referenceTextbookId: string;
}

interface ChapterMapping {
  student_chapter_number: number;
  student_chapter_title: string;
  student_topics: string[];
  reference_chapter_number: number | null;
  reference_chapter_title: string | null;
  reference_topics: string[];
  match_confidence: number;
  is_exact_match: boolean;
  topics_coverage_percentage: number;
  missing_topics: string[];
  extra_topics: string[];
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

    const { textbookIndexId, referenceTextbookId }: MapRequest = await req.json();

    console.log(`[map-chapters-to-reference] Mapping textbook ${textbookIndexId} to reference ${referenceTextbookId}`);

    // 1. Fetch student textbook
    const { data: studentTextbook, error: studentError } = await supabase
      .from('textbook_indices')
      .select('*')
      .eq('id', textbookIndexId)
      .single();

    if (studentError || !studentTextbook) {
      throw new Error('Student textbook not found');
    }

    // 2. Fetch reference textbook
    const { data: referenceTextbook, error: referenceError } = await supabase
      .from('curriculum_textbook_references')
      .select('*')
      .eq('id', referenceTextbookId)
      .single();

    if (referenceError || !referenceTextbook) {
      throw new Error('Reference textbook not found');
    }

    const studentChapters = studentTextbook.extracted_chapters || [];
    const referenceChapters = referenceTextbook.chapters || [];

    if (studentChapters.length === 0) {
      throw new Error('Student textbook has no chapters to map');
    }

    if (referenceChapters.length === 0) {
      throw new Error('Reference textbook has no chapters');
    }

    console.log(`[map-chapters-to-reference] Student: ${studentChapters.length} chapters, Reference: ${referenceChapters.length} chapters`);

    // 3. Create chapter-by-chapter mappings
    const mappings: ChapterMapping[] = [];
    let totalMappedChapters = 0;
    let totalMissingTopics = 0;

    for (let i = 0; i < studentChapters.length; i++) {
      const studentChap = studentChapters[i];
      const studentTitle = (studentChap.title || '').toLowerCase();
      const studentTopics = studentChap.topics || [];
      const studentChapterNum = studentChap.chapter_number || (i + 1);

      let bestMatch: any = null;
      let bestMatchScore = 0;
      let bestMatchIndex = -1;

      // Find best matching reference chapter
      for (let j = 0; j < referenceChapters.length; j++) {
        const refChap = referenceChapters[j];
        const refTitle = (refChap.title || '').toLowerCase();

        // Calculate title similarity
        let titleScore = 0;
        if (studentTitle === refTitle) {
          titleScore = 100; // Exact match
        } else if (studentTitle.includes(refTitle) || refTitle.includes(studentTitle)) {
          titleScore = 80; // Substring match
        } else {
          // Word overlap scoring
          const studentWords = studentTitle.split(/\s+/);
          const refWords = refTitle.split(/\s+/);
          const commonWords = studentWords.filter((word: string) => 
            word.length > 3 && refWords.includes(word)
          );
          titleScore = (commonWords.length / Math.max(studentWords.length, refWords.length)) * 60;
        }

        // Chapter number proximity bonus
        const expectedRefChapterNum = refChap.chapter_number || (j + 1);
        const chapterNumDiff = Math.abs(studentChapterNum - expectedRefChapterNum);
        const proximityBonus = chapterNumDiff === 0 ? 20 : (chapterNumDiff === 1 ? 10 : 0);

        const totalScore = titleScore + proximityBonus;

        if (totalScore > bestMatchScore) {
          bestMatchScore = totalScore;
          bestMatch = refChap;
          bestMatchIndex = j;
        }
      }

      // Prepare mapping data
      const refTopics = bestMatch?.topics || [];
      const isExactMatch = bestMatchScore >= 90;
      
      // Calculate topic coverage
      let coveragePercentage = 0;
      let missingTopics: string[] = [];
      let extraTopics: string[] = [];

      if (refTopics.length > 0) {
        // Simple topic comparison (case-insensitive)
        const studentTopicsLower = studentTopics.map((t: string) => t.toLowerCase());
        const refTopicsLower = refTopics.map((t: string) => t.toLowerCase());

        const coveredTopics = refTopicsLower.filter((rt: string) => 
          studentTopicsLower.some((st: string) => st.includes(rt) || rt.includes(st))
        );

        coveragePercentage = (coveredTopics.length / refTopicsLower.length) * 100;

        missingTopics = refTopics.filter((rt: string) => 
          !studentTopicsLower.some((st: string) => st.toLowerCase().includes(rt.toLowerCase()) || rt.toLowerCase().includes(st.toLowerCase()))
        );

        extraTopics = studentTopics.filter((st: string) => 
          !refTopicsLower.some((rt: string) => rt.includes(st.toLowerCase()) || st.toLowerCase().includes(rt))
        );
      }

      const mapping: ChapterMapping = {
        student_chapter_number: studentChapterNum,
        student_chapter_title: studentChap.title || `Chapter ${studentChapterNum}`,
        student_topics: studentTopics,
        reference_chapter_number: bestMatch ? (bestMatch.chapter_number || bestMatchIndex + 1) : null,
        reference_chapter_title: bestMatch ? bestMatch.title : null,
        reference_topics: refTopics,
        match_confidence: Math.round(bestMatchScore * 100) / 100,
        is_exact_match: isExactMatch,
        topics_coverage_percentage: Math.round(coveragePercentage * 100) / 100,
        missing_topics: missingTopics,
        extra_topics: extraTopics
      };

      mappings.push(mapping);

      if (bestMatch) {
        totalMappedChapters++;
      }
      totalMissingTopics += missingTopics.length;

      console.log(`[map-chapters-to-reference] Ch${studentChapterNum} "${studentChap.title}" → ${bestMatch ? `Ch${mapping.reference_chapter_number} "${bestMatch.title}"` : 'No match'} (${bestMatchScore.toFixed(1)}%)`);
    }

    // 4. Insert mappings into database
    const insertData = mappings.map(m => ({
      student_textbook_id: textbookIndexId,
      reference_textbook_id: referenceTextbookId,
      ...m
    }));

    // Delete existing mappings first
    await supabase
      .from('textbook_chapter_mapping')
      .delete()
      .eq('student_textbook_id', textbookIndexId);

    const { error: insertError } = await supabase
      .from('textbook_chapter_mapping')
      .insert(insertData);

    if (insertError) {
      console.error('[map-chapters-to-reference] Failed to insert mappings:', insertError);
      throw new Error('Failed to save chapter mappings');
    }

    // 5. Calculate overall mapping confidence
    const avgConfidence = mappings.reduce((sum, m) => sum + m.match_confidence, 0) / mappings.length;
    const coveragePercentage = (totalMappedChapters / studentChapters.length) * 100;

    // 6. Update textbook_indices with mapping info
    const { error: updateError } = await supabase
      .from('textbook_indices')
      .update({
        reference_textbook_id: referenceTextbookId,
        mapping_confidence: Math.round(avgConfidence * 100) / 100,
        mapping_status: avgConfidence >= 70 ? 'mapped' : (avgConfidence >= 40 ? 'manual' : 'no_match'),
        curriculum_type: referenceTextbook.curriculum_type,
        updated_at: new Date().toISOString()
      })
      .eq('id', textbookIndexId);

    if (updateError) {
      console.error('[map-chapters-to-reference] Failed to update textbook index:', updateError);
    }

    console.log(`[map-chapters-to-reference] Mapping complete: ${totalMappedChapters}/${studentChapters.length} chapters mapped, avg confidence: ${avgConfidence.toFixed(2)}%`);

    return new Response(
      JSON.stringify({
        overall_confidence: Math.round(avgConfidence * 100) / 100,
        mapped_chapters: totalMappedChapters,
        total_chapters: studentChapters.length,
        coverage_percentage: Math.round(coveragePercentage * 100) / 100,
        missing_topics_count: totalMissingTopics,
        mappings: mappings
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[map-chapters-to-reference] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});