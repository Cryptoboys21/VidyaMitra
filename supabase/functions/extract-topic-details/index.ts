import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const FUNCTION_VERSION = "extract-topic-details@2026-01-09.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type ExtractRequest = {
  imageUrls: string[];
  referenceTextbookId?: string;
  subject: string;
  gradeLevel: string;
  curriculumType?: string;
  existingChapters?: any[];
};

type ExtractedTopic = {
  chapter_index: number;
  topic_name: string;
  sub_topics: string[];
  difficulty_level: "easy" | "medium" | "hard";
  estimated_hours: number;
  page_number: number | null;
  chapter_title_detected?: string | null;
  chapter_number_detected?: string | null;
};

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function extractFilePath(url: string): string | null {
  try {
    const urlObj = new URL(url);

    // signed URL pattern
    const pathMatch = urlObj.pathname.match(/\/object\/sign\/[^/]+\/(.+)/);
    if (pathMatch) return decodeURIComponent(pathMatch[1].split("?")[0]);

    // public url pattern
    const storageMatch = urlObj.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/[^/]+\/(.+)/);
    if (storageMatch) return decodeURIComponent(storageMatch[1].split("?")[0]);

    return null;
  } catch {
    return null;
  }
}

function getContentType(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase();
  const types: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
  };
  return types[ext || ""] || "image/jpeg";
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenSet(s: string): Set<string> {
  const n = normalizeText(s);
  if (!n) return new Set();
  return new Set(n.split(" ").filter(Boolean));
}

function tokenOverlapScore(a: string, b: string): number {
  const A = tokenSet(a);
  const B = tokenSet(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

function buildChapterTitles(existingChapters: any[] | undefined): string[] {
  if (!Array.isArray(existingChapters)) return [];
  return existingChapters.map((ch, i) => {
    if (typeof ch === "string") return ch;
    return ch?.title || ch?.name || `Chapter ${i + 1}`;
  });
}

function mapToChapterIndex(
  topic: ExtractedTopic,
  chapterTitles: string[],
): { chapter_index: number; mapping_reason: string } {
  const maxIndex = Math.max(0, chapterTitles.length - 1);

  // 1) If we detect chapter number, use it (1-based -> 0-based)
  const chapterNumRaw = (topic.chapter_number_detected || "").toString();
  const chapterNum = parseInt(chapterNumRaw.replace(/[^0-9]/g, ""), 10);
  if (!isNaN(chapterNum) && chapterNum >= 1 && chapterNum <= chapterTitles.length) {
    return { chapter_index: chapterNum - 1, mapping_reason: "chapter_number_detected" };
  }

  // 2) Title similarity
  const detectedTitle = (topic.chapter_title_detected || "").toString().trim();
  if (detectedTitle && chapterTitles.length > 0) {
    let bestIdx = 0;
    let bestScore = 0;
    for (let i = 0; i < chapterTitles.length; i++) {
      const score = tokenOverlapScore(detectedTitle, chapterTitles[i]);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestScore >= 0.35) {
      return { chapter_index: bestIdx, mapping_reason: `chapter_title_match_${bestScore.toFixed(2)}` };
    }
  }

  // 3) Fallback to model provided index but clamp
  const idx = Number.isFinite(topic.chapter_index) ? Math.trunc(topic.chapter_index) : 0;
  const clamped = Math.min(Math.max(idx, 0), maxIndex);
  return { chapter_index: clamped, mapping_reason: "fallback_chapter_index" };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const startedAt = Date.now();

  try {
    console.log(`${FUNCTION_VERSION} start`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
      throw new Error("Backend env not configured (SUPABASE_URL/SERVICE_ROLE/ANON). ");
    }
    if (!lovableApiKey) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Admin client for storage + role checks
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({
        success: false,
        error: "Authorization header required",
        topics: [],
      }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: authData, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !authData?.user) {
      return new Response(JSON.stringify({
        success: false,
        error: "Authentication failed",
        topics: [],
      }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check admin role
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError || !roleData) {
      return new Response(JSON.stringify({
        success: false,
        error: "Admin access required",
        topics: [],
      }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = (await req.json()) as ExtractRequest;
    const { imageUrls, subject, gradeLevel, curriculumType, existingChapters } = body;

    if (!subject || !gradeLevel) {
      return new Response(JSON.stringify({
        success: false,
        error: "subject and gradeLevel are required",
        topics: [],
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
      return new Response(JSON.stringify({
        success: false,
        error: "At least one image URL is required",
        topics: [],
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const chapterTitles = buildChapterTitles(existingChapters);
    const chapterContext = chapterTitles
      .map((t, i) => `Chapter ${i} (0-based): ${t}`)
      .join("\n");

    console.log(`${FUNCTION_VERSION} images=${imageUrls.length} subject=${subject} grade=${gradeLevel}`);

    // Download + convert images to base64 data URLs
    const imageDataUrls: { dataUrl: string; bytes: number; path: string }[] = [];

    for (const imageUrl of imageUrls) {
      const filePath = extractFilePath(imageUrl);
      if (!filePath) {
        console.log(`${FUNCTION_VERSION} skip_image_no_path url=${imageUrl}`);
        continue;
      }

      const { data: fileData, error: downloadError } = await supabaseAdmin.storage
        .from("textbook-indices")
        .download(filePath);

      if (downloadError || !fileData) {
        console.log(`${FUNCTION_VERSION} download_failed path=${filePath} err=${downloadError?.message || "unknown"}`);
        continue;
      }

      const arrayBuffer = await fileData.arrayBuffer();
      const bytes = arrayBuffer.byteLength;
      const base64 = arrayBufferToBase64(arrayBuffer);
      const contentType = getContentType(filePath);
      const dataUrl = `data:${contentType};base64,${base64}`;

      imageDataUrls.push({ dataUrl, bytes, path: filePath });
    }

    const diagnostics = {
      function_version: FUNCTION_VERSION,
      images_received: imageUrls.length,
      images_converted: imageDataUrls.length,
      image_bytes: imageDataUrls.map((i) => ({ path: i.path, bytes: i.bytes })),
    };

    if (imageDataUrls.length === 0) {
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to download/convert images (check storage permissions + URL format)",
        topics: [],
        diagnostics,
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Tool calling schema (robust parsing)
    const tools = [
      {
        type: "function",
        function: {
          name: "extract_topics",
          description: "Extract topics from textbook images and map to existing chapters.",
          parameters: {
            type: "object",
            properties: {
              topics: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    chapter_index: { type: "integer", description: "0-based chapter index" },
                    chapter_title_detected: { type: ["string", "null"] },
                    chapter_number_detected: { type: ["string", "null"] },
                    topic_name: { type: "string" },
                    sub_topics: { type: "array", items: { type: "string" } },
                    difficulty_level: { type: "string", enum: ["easy", "medium", "hard"] },
                    estimated_hours: { type: "integer", minimum: 1, maximum: 5 },
                    page_number: { type: ["integer", "null"] },
                  },
                  required: ["chapter_index", "topic_name", "sub_topics", "difficulty_level", "estimated_hours", "page_number"],
                  additionalProperties: false,
                },
              },
              extraction_confidence: { type: "number", minimum: 0, maximum: 1 },
              notes: { type: "string" },
            },
            required: ["topics", "extraction_confidence", "notes"],
            additionalProperties: false,
          },
        },
      },
    ];

    const systemPrompt = `You extract topic lists from textbook images.

Subject: ${subject}
Grade Level: ${gradeLevel}
Curriculum: ${curriculumType || ""}

EXISTING CHAPTERS (0-based index):
${chapterContext || "(none provided)"}

Rules:
- Read ALL visible headings + bullet lists.
- Extract EVERY topic line.
- If the image shows chapter headings, capture them in chapter_title_detected and/or chapter_number_detected.
- Always set chapter_index (0-based). If unsure, guess the best match.
- Keep topic_name short but specific. Put details into sub_topics.
- estimated_hours must be 1-5.
- page_number null if not visible.

Return ONLY via the extract_topics tool.`;

    const imageContents = imageDataUrls.map((img) => ({
      type: "image_url",
      image_url: { url: img.dataUrl },
    }));

    const aiBody: any = {
      model: "google/gemini-2.5-pro",
      temperature: 0.2,
      max_tokens: 8000,
      tools,
      tool_choice: { type: "function", function: { name: "extract_topics" } },
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Extract all topics from these images and map them to the existing chapters.",
            },
            ...imageContents,
          ],
        },
      ],
    };

    console.log(`${FUNCTION_VERSION} calling_ai images=${imageContents.length}`);

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(aiBody),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();

      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({
          success: false,
          error: "Rate limit exceeded. Please try again later.",
          topics: [],
          diagnostics: { ...diagnostics, ai_status: 429 },
        }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({
          success: false,
          error: "AI credits required. Please add funds to continue.",
          topics: [],
          diagnostics: { ...diagnostics, ai_status: 402 },
        }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      return new Response(JSON.stringify({
        success: false,
        error: `AI gateway error (${aiResponse.status})`,
        topics: [],
        diagnostics: { ...diagnostics, ai_status: aiResponse.status, ai_error: errorText.slice(0, 800) },
      }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const result = await aiResponse.json();

    const toolCalls = result?.choices?.[0]?.message?.tool_calls;
    const firstCall = Array.isArray(toolCalls) ? toolCalls[0] : null;
    const argsStr = firstCall?.function?.arguments;

    if (!argsStr) {
      return new Response(JSON.stringify({
        success: false,
        error: "AI returned no tool call (cannot parse topics)",
        topics: [],
        diagnostics: { ...diagnostics, ai_tool_calls_present: !!toolCalls },
      }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let parsed: { topics: ExtractedTopic[]; extraction_confidence: number; notes: string };
    try {
      parsed = JSON.parse(argsStr);
    } catch {
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to parse AI tool output",
        topics: [],
        diagnostics: { ...diagnostics, ai_args_preview: String(argsStr).slice(0, 800) },
      }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const rawTopics = Array.isArray(parsed.topics) ? parsed.topics : [];

    // Post-process: deterministic chapter mapping + sanitize fields
    const mappedTopics = rawTopics
      .map((t) => {
        const safe: ExtractedTopic = {
          chapter_index: Number.isFinite(t.chapter_index) ? Math.trunc(t.chapter_index) : 0,
          topic_name: (t.topic_name || "").toString().trim(),
          sub_topics: Array.isArray(t.sub_topics) ? t.sub_topics.map((x) => (x || "").toString().trim()).filter(Boolean) : [],
          difficulty_level: (t.difficulty_level === "easy" || t.difficulty_level === "hard" || t.difficulty_level === "medium")
            ? t.difficulty_level
            : "medium",
          estimated_hours: Math.min(5, Math.max(1, Math.trunc(Number(t.estimated_hours) || 1))),
          page_number: (t.page_number === null || t.page_number === undefined) ? null : Math.trunc(Number(t.page_number)),
          chapter_title_detected: t.chapter_title_detected ?? null,
          chapter_number_detected: t.chapter_number_detected ?? null,
        };

        const mapped = mapToChapterIndex(safe, chapterTitles);
        return { ...safe, chapter_index: mapped.chapter_index, _mapping_reason: mapped.mapping_reason } as any;
      })
      .filter((t) => t.topic_name);

    const tookMs = Date.now() - startedAt;

    if (mappedTopics.length === 0) {
      return new Response(JSON.stringify({
        success: false,
        error: "No topics extracted. Likely cause: image text too small/blurred OR images are not topic pages.",
        topics: [],
        diagnostics: {
          ...diagnostics,
          ai_notes: parsed.notes,
          extraction_confidence: parsed.extraction_confidence,
          duration_ms: tookMs,
        },
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    console.log(`${FUNCTION_VERSION} extracted_topics=${mappedTopics.length} ms=${tookMs}`);

    return new Response(JSON.stringify({
      success: true,
      topics: mappedTopics,
      confidence: parsed.extraction_confidence ?? 0.8,
      notes: parsed.notes ?? "",
      diagnostics: { ...diagnostics, duration_ms: tookMs },
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(`${FUNCTION_VERSION} error`, errorMessage);

    return new Response(JSON.stringify({
      success: false,
      error: errorMessage,
      topics: [],
      diagnostics: { function_version: FUNCTION_VERSION },
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
