import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AnalyzeRequest {
  imageUrls: string[];
  curriculumType: string;
  gradeLevel: string;
  subject: string;
  state?: string;
}

interface ChapterData {
  chapter_number: string;
  title: string;
  topics: string[];
  sub_topics?: { topic_number: string; title: string; page?: number }[];
  page_number?: number;
  exercises?: string[];
}

interface AnalysisResult {
  book_info: {
    title: string;
    publisher: string;
    isbn?: string;
    edition?: string;
    academic_year?: string;
  };
  chapters: ChapterData[];
  verification: {
    detected_subject: string;
    detected_grade: string;
    detected_board: string;
    confidence_scores: {
      subject: number;
      grade: number;
      board: number;
    };
    matches_input: boolean;
  };
  enrichment: {
    official_publisher?: string;
    related_sub_subjects: string[];
    ai_suggested_topics: string[];
    academic_year?: string;
  };
}

// Helper function to convert array buffer to base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Helper function to extract file path from URL
function extractFilePath(url: string): string | null {
  // URL format: https://xxx.supabase.co/storage/v1/object/public/textbook-indices/references/filename.jpg
  const match = url.match(/\/storage\/v1\/object\/public\/textbook-indices\/(.+)$/);
  if (match) return match[1];
  
  // Also try signed URL format
  const signedMatch = url.match(/\/storage\/v1\/object\/sign\/textbook-indices\/(.+?)\?/);
  if (signedMatch) return signedMatch[1];
  
  return null;
}

// Helper function to get content type from file extension
function getContentType(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'gif':
      return 'image/gif';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/jpeg';
  }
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

    // Authenticate user
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Verify admin role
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

    const { imageUrls, curriculumType, gradeLevel, subject, state }: AnalyzeRequest = await req.json();

    if (!imageUrls || imageUrls.length === 0) {
      return new Response(JSON.stringify({ error: 'At least one image URL is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log('[analyze-reference-textbook] Starting analysis:', { 
      imageCount: imageUrls.length, 
      curriculumType, 
      gradeLevel, 
      subject 
    });

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Download images from private bucket and convert to base64
    console.log('[analyze-reference-textbook] Downloading images from storage...');
    const imageContent: { type: 'image_url'; image_url: { url: string } }[] = [];
    
    for (const imageUrl of imageUrls) {
      const filePath = extractFilePath(imageUrl);
      if (!filePath) {
        console.error('[analyze-reference-textbook] Failed to extract file path from URL:', imageUrl);
        continue;
      }
      
      console.log('[analyze-reference-textbook] Downloading:', filePath);
      
      const { data: imageData, error: downloadError } = await supabase.storage
        .from('textbook-indices')
        .download(filePath);
      
      if (downloadError || !imageData) {
        console.error('[analyze-reference-textbook] Failed to download image:', downloadError);
        continue;
      }
      
      // Convert to base64 data URL
      const arrayBuffer = await imageData.arrayBuffer();
      const base64 = arrayBufferToBase64(arrayBuffer);
      const contentType = getContentType(filePath);
      const dataUrl = `data:${contentType};base64,${base64}`;
      
      imageContent.push({
        type: 'image_url',
        image_url: { url: dataUrl }
      });
    }

    if (imageContent.length === 0) {
      return new Response(JSON.stringify({ error: 'Failed to download any images' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    console.log('[analyze-reference-textbook] Successfully prepared', imageContent.length, 'images for analysis');

    // Comprehensive extraction and verification prompt
    const systemPrompt = `You are an expert educational content analyzer specializing in Indian textbooks and curricula.

You are analyzing textbook index/table of contents pages for:
- Expected Curriculum/Board: ${curriculumType}
- Expected Grade: ${gradeLevel}
- Expected Subject: ${subject}
${state ? `- State: ${state}` : ''}

Your task is to:
1. EXTRACT all visible content from the index pages (book info, chapters, topics)
2. VERIFY if the content matches the expected curriculum, grade, and subject
3. ENRICH the data with your knowledge about this textbook (if recognizable)

Return ONLY valid JSON (no markdown code fences):
{
  "book_info": {
    "title": "Full book title as visible or inferred",
    "publisher": "Publisher name (e.g., NCERT, Maharashtra State Board, etc.)",
    "isbn": "ISBN if visible, or null",
    "edition": "Edition info if visible",
    "academic_year": "Academic year if visible or can be inferred (e.g., 2023-24)"
  },
  "chapters": [
    {
      "chapter_number": "1",
      "title": "Chapter Title",
      "topics": ["Topic 1", "Topic 2", "Topic 3"],
      "sub_topics": [
        {"topic_number": "1.1", "title": "Sub-topic Title", "page": 5}
      ],
      "page_number": 1,
      "exercises": ["Exercise 1.1", "Exercise 1.2"]
    }
  ],
  "verification": {
    "detected_subject": "The actual subject you detect from content",
    "detected_grade": "The grade level you detect (e.g., '10', '12')",
    "detected_board": "The board/curriculum you detect (e.g., 'Maharashtra Board', 'CBSE')",
    "confidence_scores": {
      "subject": 95,
      "grade": 90,
      "board": 85
    },
    "matches_input": true
  },
  "enrichment": {
    "official_publisher": "Full official publisher name if known",
    "related_sub_subjects": ["Algebra", "Geometry", "Statistics"],
    "ai_suggested_topics": ["Topics you know should be in this book but weren't visible"],
    "academic_year": "2023-24"
  }
}

IMPORTANT RULES:
- Extract ALL chapters visible across all pages
- Include ALL sub-topics with their numbering (e.g., 1.1, 1.2, 2.1)
- Include exercises/problems sections if visible
- Be honest about confidence scores - if unsure, use lower scores
- If content doesn't match expected input, set matches_input to false
- Use your knowledge to identify missing topics that should be in this textbook
- For Indian state boards, identify the official board name (e.g., "Maharashtra State Board of Secondary and Higher Secondary Education")`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Analyze these ${imageContent.length} textbook index page(s) and extract all information. Verify if it matches ${subject} for ${gradeLevel} under ${curriculumType}. Enrich with your knowledge about this textbook.`
              },
              ...imageContent
            ]
          }
        ],
        temperature: 0.1
      })
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('[analyze-reference-textbook] AI error:', errorText);
      
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please add credits to continue.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      
      throw new Error('AI analysis failed');
    }

    const aiResult = await aiResponse.json();
    let content = aiResult.choices[0].message.content.trim();

    // Strip markdown code fences if present
    if (content.startsWith('```')) {
      content = content.replace(/^```(?:json|JSON)?\s*\n/, '').replace(/\n```\s*$/, '').trim();
    }

    let analysis: AnalysisResult;
    try {
      analysis = JSON.parse(content);
    } catch (parseError) {
      console.error('[analyze-reference-textbook] Failed to parse AI response:', content);
      throw new Error('Failed to parse AI analysis result');
    }

    // Validate and normalize the result
    if (!analysis.chapters) analysis.chapters = [];
    if (!analysis.book_info) {
      analysis.book_info = {
        title: '',
        publisher: ''
      };
    }
    if (!analysis.verification) {
      analysis.verification = {
        detected_subject: subject,
        detected_grade: gradeLevel,
        detected_board: curriculumType,
        confidence_scores: { subject: 50, grade: 50, board: 50 },
        matches_input: false
      };
    }
    if (!analysis.enrichment) {
      analysis.enrichment = {
        related_sub_subjects: [],
        ai_suggested_topics: []
      };
    }

    console.log('[analyze-reference-textbook] Analysis complete:', {
      chaptersFound: analysis.chapters.length,
      verification: analysis.verification,
      bookTitle: analysis.book_info.title
    });

    return new Response(
      JSON.stringify({
        success: true,
        analysis,
        processed_at: new Date().toISOString(),
        image_count: imageContent.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[analyze-reference-textbook] Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
