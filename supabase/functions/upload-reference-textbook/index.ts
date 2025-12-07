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
  imageUrl?: string; // Optional - if provided, will extract chapters
  bookDetails: {
    title: string;
    publisher?: string;
    edition?: string;
    publicationYear?: number;
    isbn?: string;
    isOfficial: boolean;
  };
  chapters?: any[]; // Optional - if provided directly (manual entry or edit)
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

// Check if curriculum type is a state board
function isStateBoard(curriculumType: string): boolean {
  if (!curriculumType) return false;
  
  const nationalBoards = ['CBSE', 'ICSE', 'IB', 'Cambridge', 'NIOS', 'UPSC', 'MPSC'];
  if (nationalBoards.includes(curriculumType)) return false;
  
  // Check if it's a known state board
  if (BOARD_TO_STATE_MAP[curriculumType]) return true;
  
  // Check if it contains "Board" and is not a national board
  if (curriculumType.includes('Board')) return true;
  
  return false;
}

// Get state from board name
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
      imageUrl,
      bookDetails,
      chapters: providedChapters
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
      book: bookDetails.title 
    });

    let chaptersData = providedChapters || [];
    let referenceImageUrl = imageUrl || null;

    // If image URL provided, extract chapters using AI
    if (imageUrl && (!providedChapters || providedChapters.length === 0)) {
      console.log('[upload-reference-textbook] Extracting chapters from image...');

      const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
      if (!lovableApiKey) {
        throw new Error('LOVABLE_API_KEY not configured');
      }

      try {
        // Extract using same logic as student upload
        const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${lovableApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash',
            messages: [
              {
                role: 'system',
                content: `Extract textbook table of contents as JSON. Return ONLY valid JSON (no markdown):
{
  "chapters": [
    {
      "chapter_number": "1",
      "title": "Chapter Title",
      "topics": ["Topic 1", "Topic 2", "Topic 3"],
      "page_number": 15
    }
  ]
}
Extract ALL visible chapters with ALL sub-topics.`
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: 'Extract all chapters and topics from this textbook index page:'
                  },
                  {
                    type: 'image_url',
                    image_url: { url: imageUrl }
                  }
                ]
              }
            ],
            temperature: 0.1
          })
        });

        if (!aiResponse.ok) {
          console.error('[upload-reference-textbook] AI extraction failed:', await aiResponse.text());
          throw new Error('Failed to extract chapters from image');
        }

        const aiResult = await aiResponse.json();
        let content = aiResult.choices[0].message.content.trim();

        // Strip markdown code fences
        if (content.startsWith('```')) {
          content = content.replace(/^```(?:json|JSON)?\s*\n/, '').replace(/\n```\s*$/, '').trim();
        }

        const extracted = JSON.parse(content);
        chaptersData = extracted.chapters || [];

        console.log(`[upload-reference-textbook] Extracted ${chaptersData.length} chapters from image`);
      } catch (extractError) {
        console.error('[upload-reference-textbook] Extraction error:', extractError);
        // Continue with empty chapters - admin can add manually
        chaptersData = [];
      }
    }

    // Validate chapters data
    if (chaptersData.length === 0) {
      console.warn('[upload-reference-textbook] No chapters provided, creating reference without chapters');
    }

    // Insert reference textbook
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
        reference_image_url: referenceImageUrl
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
        state_auto_detected: !providedState && finalState ? true : false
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
