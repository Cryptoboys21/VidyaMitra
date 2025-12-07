import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface UploadReferenceRequest {
  curriculumType: string;
  state?: string;
  gradeLevel: string;
  subject: string;
  subSubject?: string;
  imageUrls?: string[];
  bookDetails: {
    title: string;
    publisher?: string;
    edition?: string;
    publicationYear?: number;
    isbn?: string;
    isOfficial: boolean;
  };
  chapters?: any[];
  subSubjects?: string[];
  aiAnalysisData?: {
    verification?: any;
    enrichment?: any;
    processed_at?: string;
    image_urls?: string[];
  };
}

// Map board names to their corresponding states
const BOARD_TO_STATE_MAP: Record<string, string> = {
  'Maharashtra Board': 'Maharashtra',
  'Tamil Nadu Board': 'Tamil Nadu',
  'Karnataka Board': 'Karnataka',
  'Kerala Board': 'Kerala',
  'Andhra Pradesh Board': 'Andhra Pradesh',
  'Telangana Board': 'Telangana',
  'West Bengal Board': 'West Bengal',
  'Bihar Board': 'Bihar',
  'Odisha Board': 'Odisha',
  'Jharkhand Board': 'Jharkhand',
  'UP Board': 'Uttar Pradesh',
  'MP Board': 'Madhya Pradesh',
  'Rajasthan Board': 'Rajasthan',
  'Gujarat Board': 'Gujarat',
  'Punjab Board': 'Punjab',
  'Haryana Board': 'Haryana',
  'Himachal Pradesh Board': 'Himachal Pradesh',
  'Uttarakhand Board': 'Uttarakhand',
  'Chhattisgarh Board': 'Chhattisgarh',
  'Goa Board': 'Goa',
  'Assam Board': 'Assam',
  'Meghalaya Board': 'Meghalaya',
  'Manipur Board': 'Manipur',
  'Mizoram Board': 'Mizoram',
  'Nagaland Board': 'Nagaland',
  'Tripura Board': 'Tripura',
  'Sikkim Board': 'Sikkim',
  'Arunachal Pradesh Board': 'Arunachal Pradesh',
  'J&K Board': 'Jammu & Kashmir',
  'Ladakh Board': 'Ladakh',
  'Puducherry Board': 'Puducherry',
  'Delhi Board': 'Delhi',
};

function isStateBoard(curriculumType: string): boolean {
  if (!curriculumType) return false;
  const nationalBoards = ['CBSE', 'ICSE', 'IB', 'Cambridge', 'NIOS', 'UPSC', 'MPSC'];
  if (nationalBoards.includes(curriculumType)) return false;
  if (BOARD_TO_STATE_MAP[curriculumType]) return true;
  if (curriculumType.includes('Board')) return true;
  return false;
}

function getStateFromBoard(curriculumType: string): string | null {
  return BOARD_TO_STATE_MAP[curriculumType] || null;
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

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Verify user is admin
    const { data: roles } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    const isAdmin = roles?.some(r => r.role === 'admin');
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const {
      curriculumType,
      state: providedState,
      gradeLevel,
      subject,
      subSubject,
      imageUrls,
      bookDetails,
      chapters: providedChapters,
      subSubjects,
      aiAnalysisData
    }: UploadReferenceRequest = await req.json();

    // Auto-detect state from curriculum type if it's a state board and state not provided
    let finalState = providedState || null;
    if (isStateBoard(curriculumType) && !finalState) {
      finalState = getStateFromBoard(curriculumType);
      console.log(`[upload-reference-textbook] Auto-detected state: ${finalState} from curriculum: ${curriculumType}`);
    }

    console.log('[upload-reference-textbook] Admin upload:', { 
      curriculumType, 
      state: finalState, 
      gradeLevel, 
      subject, 
      book: bookDetails.title,
      hasAiAnalysis: !!aiAnalysisData,
      chaptersCount: providedChapters?.length || 0
    });

    // Prepare chapters data
    const chaptersData = providedChapters || [];

    // Prepare AI analysis data with image URLs
    const analysisData = aiAnalysisData ? {
      ...aiAnalysisData,
      image_urls: imageUrls || [],
      saved_at: new Date().toISOString()
    } : null;

    // Get the first image URL for the reference image
    const referenceImageUrl = imageUrls && imageUrls.length > 0 ? imageUrls[0] : null;

    // Insert reference textbook with enhanced data
    const { data: newReference, error: insertError } = await supabase
      .from('curriculum_textbook_references')
      .insert({
        curriculum_type: curriculumType,
        state: finalState,
        grade_level: gradeLevel,
        subject: subject,
        sub_subject: subSubject || null,
        book_title: bookDetails.title,
        publisher: bookDetails.publisher || null,
        edition: bookDetails.edition || null,
        publication_year: bookDetails.publicationYear || null,
        isbn: bookDetails.isbn || null,
        chapters: chaptersData,
        total_chapters: chaptersData.length,
        is_official: bookDetails.isOfficial,
        popularity_score: 0,
        verified_by: user.id,
        verified_at: new Date().toISOString(),
        reference_image_url: referenceImageUrl,
        ai_analysis_data: analysisData,
        sub_subjects: subSubjects || null
      })
      .select()
      .single();

    if (insertError) {
      console.error('[upload-reference-textbook] Insert error:', insertError);
      throw insertError;
    }

    console.log('[upload-reference-textbook] Successfully created reference:', newReference.id);

    return new Response(
      JSON.stringify({
        success: true,
        reference: newReference,
        chapters_extracted: chaptersData.length,
        state_auto_detected: !providedState && finalState ? true : false,
        has_ai_analysis: !!analysisData
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[upload-reference-textbook] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
