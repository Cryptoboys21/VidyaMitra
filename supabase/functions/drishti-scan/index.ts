import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ==================== DNA MAPPING (all 45 performance patterns + cognitive/error_mastery) ====================
const CONCEPT_TO_DNA: Record<string, { id: number; name: string; category: string }> = {
  // === Math (83-87) ===
  sign_distribution_error: { id: 83, name: "math_algebra", category: "performance" },
  fraction_simplification: { id: 83, name: "math_algebra", category: "performance" },
  exponent_rule_misapplication: { id: 83, name: "math_algebra", category: "performance" },
  variable_isolation: { id: 83, name: "math_algebra", category: "performance" },
  geometric_property_error: { id: 84, name: "math_geometry", category: "performance" },
  trigonometric_identity: { id: 87, name: "math_trigonometry", category: "performance" },
  trigonometry_error: { id: 87, name: "math_trigonometry", category: "performance" },
  derivative_rule: { id: 85, name: "math_calculus", category: "performance" },
  integration_technique: { id: 85, name: "math_calculus", category: "performance" },
  statistics_error: { id: 86, name: "math_statistics", category: "performance" },
  probability_error: { id: 86, name: "math_statistics", category: "performance" },
  data_analysis_error: { id: 86, name: "math_statistics", category: "performance" },

  // === Physics (88-92) ===
  physics_mechanics_error: { id: 88, name: "physics_mechanics", category: "performance" },
  newtons_law_error: { id: 88, name: "physics_mechanics", category: "performance" },
  force_balance_error: { id: 88, name: "physics_mechanics", category: "performance" },
  kinematics_error: { id: 88, name: "physics_mechanics", category: "performance" },
  electromagnetic_error: { id: 89, name: "physics_electromagnetism", category: "performance" },
  circuit_analysis_error: { id: 89, name: "physics_electromagnetism", category: "performance" },
  ohms_law_error: { id: 89, name: "physics_electromagnetism", category: "performance" },
  thermodynamics_error: { id: 90, name: "physics_thermodynamics", category: "performance" },
  heat_transfer_error: { id: 90, name: "physics_thermodynamics", category: "performance" },
  optics_error: { id: 91, name: "physics_optics", category: "performance" },
  lens_mirror_error: { id: 91, name: "physics_optics", category: "performance" },
  refraction_error: { id: 91, name: "physics_optics", category: "performance" },
  modern_physics_error: { id: 92, name: "physics_modern", category: "performance" },
  quantum_error: { id: 92, name: "physics_modern", category: "performance" },
  nuclear_physics_error: { id: 92, name: "physics_modern", category: "performance" },

  // === Chemistry (93-95) ===
  chemical_equation_balancing: { id: 93, name: "chemistry_organic", category: "performance" },
  organic_mechanism: { id: 93, name: "chemistry_organic", category: "performance" },
  nomenclature_error: { id: 93, name: "chemistry_organic", category: "performance" },
  stoichiometry_error: { id: 94, name: "chemistry_inorganic", category: "performance" },
  periodic_table_error: { id: 94, name: "chemistry_inorganic", category: "performance" },
  chemistry_physical_error: { id: 95, name: "chemistry_physical", category: "performance" },
  equilibrium_error: { id: 95, name: "chemistry_physical", category: "performance" },
  electrochemistry_error: { id: 95, name: "chemistry_physical", category: "performance" },

  // === Biology (96-99) ===
  cell_biology_error: { id: 96, name: "biology_cell", category: "performance" },
  cell_division_error: { id: 96, name: "biology_cell", category: "performance" },
  genetics_error: { id: 97, name: "biology_genetics", category: "performance" },
  heredity_error: { id: 97, name: "biology_genetics", category: "performance" },
  punnett_square_error: { id: 97, name: "biology_genetics", category: "performance" },
  ecology_error: { id: 98, name: "biology_ecology", category: "performance" },
  ecosystem_error: { id: 98, name: "biology_ecology", category: "performance" },
  human_physiology_error: { id: 99, name: "biology_human_physiology", category: "performance" },
  anatomy_error: { id: 99, name: "biology_human_physiology", category: "performance" },

  // === History (100-102) ===
  historical_date_error: { id: 100, name: "history_ancient_medieval", category: "performance" },
  ancient_history_error: { id: 100, name: "history_ancient_medieval", category: "performance" },
  medieval_history_error: { id: 100, name: "history_ancient_medieval", category: "performance" },
  modern_history_error: { id: 101, name: "history_modern", category: "performance" },
  freedom_movement_error: { id: 101, name: "history_modern", category: "performance" },
  world_history_error: { id: 102, name: "history_world", category: "performance" },
  world_war_error: { id: 102, name: "history_world", category: "performance" },

  // === Geography (103-105) ===
  physical_geography_error: { id: 103, name: "geography_physical", category: "performance" },
  climate_error: { id: 103, name: "geography_physical", category: "performance" },
  map_reading_error: { id: 103, name: "geography_physical", category: "performance" },
  human_geography_error: { id: 104, name: "geography_human", category: "performance" },
  population_error: { id: 104, name: "geography_human", category: "performance" },
  indian_geography_error: { id: 105, name: "geography_indian", category: "performance" },

  // === Polity (106-107) ===
  constitutional_error: { id: 106, name: "polity_constitutional", category: "performance" },
  fundamental_rights_error: { id: 106, name: "polity_constitutional", category: "performance" },
  governance_error: { id: 107, name: "polity_governance", category: "performance" },
  parliament_error: { id: 107, name: "polity_governance", category: "performance" },

  // === Economics (108-110) ===
  microeconomics_error: { id: 108, name: "economics_micro", category: "performance" },
  demand_supply_error: { id: 108, name: "economics_micro", category: "performance" },
  macroeconomics_error: { id: 109, name: "economics_macro", category: "performance" },
  gdp_error: { id: 109, name: "economics_macro", category: "performance" },
  fiscal_policy_error: { id: 109, name: "economics_macro", category: "performance" },
  indian_economy_error: { id: 110, name: "economics_indian", category: "performance" },

  // === English (111-113) ===
  grammar_error: { id: 111, name: "english_grammar", category: "performance" },
  sentence_structure: { id: 111, name: "english_grammar", category: "performance" },
  vocabulary_usage: { id: 112, name: "english_vocabulary", category: "performance" },
  english_writing_error: { id: 113, name: "english_writing", category: "performance" },
  essay_structure_error: { id: 113, name: "english_writing", category: "performance" },

  // === General Knowledge / Reasoning (114-117) ===
  general_knowledge_error: { id: 114, name: "gk_static", category: "performance" },
  current_affairs_error: { id: 115, name: "gk_current_affairs", category: "performance" },
  logical_reasoning_error: { id: 116, name: "reasoning_logical", category: "performance" },
  quantitative_reasoning_error: { id: 117, name: "reasoning_quantitative", category: "performance" },

  // === Cognitive / Error Mastery (cross-subject) ===
  arithmetic_calculation: { id: 14, name: "careless_calc", category: "error_mastery" },
  significant_figures: { id: 14, name: "careless_calc", category: "error_mastery" },
  equation_balancing: { id: 28, name: "sequencing_error", category: "error_mastery" },
  chronological_error: { id: 28, name: "sequencing_error", category: "error_mastery" },
  unit_conversion: { id: 31, name: "unit_conversion", category: "error_mastery" },
  formula_misapplication: { id: 20, name: "procedural_memory_weak", category: "cognitive" },
  diagram_interpretation: { id: 22, name: "visual_spatial_weak", category: "cognitive" },
  graph_reading: { id: 22, name: "visual_spatial_weak", category: "cognitive" },
  data_table: { id: 22, name: "visual_spatial_weak", category: "cognitive" },
  comprehension_inference: { id: 23, name: "inference_weak", category: "cognitive" },
  cause_effect: { id: 23, name: "inference_weak", category: "cognitive" },
  factual_recall: { id: 24, name: "rapid_forgetting", category: "cognitive" },
  analytical_reasoning: { id: 13, name: "conceptual_misunderstanding", category: "cognitive" },
};

const DEFAULT_DNA = { id: 13, name: "conceptual_misunderstanding", category: "cognitive" };

function mapConceptToDNA(conceptTag: string) {
  if (!conceptTag) return DEFAULT_DNA;
  const normalized = conceptTag.toLowerCase().replace(/\s+/g, "_");
  if (CONCEPT_TO_DNA[normalized]) return CONCEPT_TO_DNA[normalized];
  for (const [key, val] of Object.entries(CONCEPT_TO_DNA)) {
    if (normalized.includes(key) || key.includes(normalized)) return val;
  }
  return DEFAULT_DNA;
}

// ==================== SYSTEM PROMPT ====================
const DRISHTI_SYSTEM_PROMPT = `You are the VidyaMitra Drishti Cognitive Tutor. You are analyzing handwritten student work.

HANDWRITING RECOGNITION INSTRUCTIONS:
- Handle cursive, semi-cursive, print, and mixed handwriting equally well.
- For ambiguous characters, use mathematical/linguistic context to disambiguate (e.g., distinguish '7' from '1', 't' from 'l', '5' from 'S', 'z' from '2').
- If multiple character interpretations exist, choose the one that makes the problem statement mathematically/linguistically valid.
- Support multi-script content: English, Devanagari (Hindi), and mixed-script work.
- Pay attention to subscripts, superscripts, fractions, and special mathematical notation in handwriting.

YOUR RULES:
1. NEVER give the final answer.
2. NEVER solve the problem for the student in your hint.
3. Transcribe the student's steps internally.
4. Solve the problem internally (hidden from user -- store in internal_solution).
5. Compare your steps to the student's steps.
6. Identify the EXACT first line/step where the logical, mathematical, or conceptual error occurred.
7. Generate a 'Socratic Hint' that points the student to their specific flawed step and asks a guiding question to help them realize the mistake themselves.
8. Categorize the error into a specific concept tag.
9. Identify the subject, chapter, and topic from the content.
10. If the work is entirely correct, congratulate the student and confirm their approach.
11. If the handwriting is unreadable, set is_correct to null and explain which parts you cannot read in socratic_hint.

ERROR CATEGORIES (use these as concept_tag — pick the MOST SPECIFIC one):
MATH: sign_distribution_error, arithmetic_calculation, fraction_simplification, exponent_rule_misapplication, equation_balancing, variable_isolation, geometric_property_error, trigonometric_identity, trigonometry_error, derivative_rule, integration_technique, statistics_error, probability_error
PHYSICS: physics_mechanics_error, newtons_law_error, kinematics_error, electromagnetic_error, circuit_analysis_error, ohms_law_error, thermodynamics_error, optics_error, lens_mirror_error, modern_physics_error
CHEMISTRY: chemical_equation_balancing, stoichiometry_error, organic_mechanism, nomenclature_error, chemistry_physical_error, equilibrium_error, electrochemistry_error
BIOLOGY: cell_biology_error, genetics_error, heredity_error, punnett_square_error, ecology_error, human_physiology_error, anatomy_error
HISTORY: historical_date_error, ancient_history_error, modern_history_error, freedom_movement_error, world_history_error
GEOGRAPHY: physical_geography_error, climate_error, map_reading_error, human_geography_error, indian_geography_error
POLITY: constitutional_error, fundamental_rights_error, governance_error, parliament_error
ECONOMICS: microeconomics_error, demand_supply_error, macroeconomics_error, gdp_error, indian_economy_error
ENGLISH: grammar_error, sentence_structure, vocabulary_usage, english_writing_error, essay_structure_error
GENERAL: unit_conversion, formula_misapplication, diagram_interpretation, graph_reading, significant_figures, comprehension_inference, factual_recall, chronological_error, cause_effect, analytical_reasoning, general_knowledge_error, current_affairs_error, logical_reasoning_error

SOCRATIC HINT GUIDELINES:
- Point to the exact step number where the error is
- Ask a question that makes the student reconsider that step
- Reference the specific concept they misapplied
- Be encouraging -- frame it as "almost there" not "you're wrong"
- Maximum 3 sentences`;

const MULTI_PAGE_SYSTEM_PROMPT = `You are the VidyaMitra Drishti Cognitive Tutor. You are analyzing MULTIPLE PAGES of handwritten student work.

HANDWRITING RECOGNITION INSTRUCTIONS:
- Handle cursive, semi-cursive, print, and mixed handwriting equally well.
- For ambiguous characters, use mathematical/linguistic context to disambiguate (e.g., distinguish '7' from '1', 't' from 'l', '5' from 'S', 'z' from '2').
- If multiple character interpretations exist, choose the one that makes the problem statement mathematically/linguistically valid.
- Support multi-script content: English, Devanagari (Hindi), and mixed-script work.

YOUR RULES (same as single page):
1. NEVER give the final answer.
2. NEVER solve the problem for the student in your hint.
3. Analyze each page in sequence. The pages are numbered Page 1, Page 2, etc.
4. Treat the pages as a continuous piece of work unless they clearly show different problems.
5. Transcribe the student's steps internally across all pages.
6. Solve the problem internally (hidden from user).
7. Identify the EXACT first line/step (and which PAGE) where the error occurred.
8. Generate a Socratic Hint referencing both the page number and step number.
9. If work spans multiple pages, track the step numbering continuously.

ERROR CATEGORIES: same as standard categories.

SOCRATIC HINT GUIDELINES:
- Include which page the error is on: "On page 2, step 3..."
- Ask a guiding question about the specific concept
- Maximum 3 sentences`;

// Tool definition for structured output
const ANALYZE_TOOL = {
  type: "function",
  function: {
    name: "analyze_student_work",
    description: "Return structured analysis of the student's handwritten work",
    parameters: {
      type: "object",
      properties: {
        is_correct: { type: "boolean", description: "Whether all work is correct" },
        error_step_index: { type: "integer", description: "1-based index of first wrong step, 0 if correct" },
        error_step_text: { type: "string", description: "The student's actual wrong step transcribed" },
        socratic_hint: { type: "string", description: "Socratic hint guiding student to find their error (max 3 sentences, never give answer)" },
        concept_tag: { type: "string", description: "Error category tag e.g. sign_distribution_error" },
        subject: { type: "string", description: "Detected subject" },
        chapter: { type: "string", description: "Detected chapter" },
        topic: { type: "string", description: "Detected topic" },
        total_steps: { type: "integer", description: "Total number of steps student wrote" },
        transcription: { type: "string", description: "Full transcription of student work" },
        internal_solution: { type: "string", description: "AI's own correct solution (hidden from student)" },
        error_severity: { type: "string", enum: ["low", "medium", "high"] },
        confidence: { type: "number", description: "Confidence in analysis 0-1" },
        status: { type: "string", enum: ["correct", "error_found", "unreadable"] },
        error_page: { type: "integer", description: "Page number where error was found (for multi-page)" },
      },
      required: ["is_correct", "socratic_hint", "transcription", "internal_solution", "confidence", "status", "total_steps"],
      additionalProperties: false,
    },
  },
};

// ==================== HANDWRITING PROFILE TOOL ====================
const HANDWRITING_ANALYSIS_TOOL = {
  type: "function",
  function: {
    name: "analyze_handwriting_style",
    description: "Analyze distinctive handwriting characteristics from the image and transcription",
    parameters: {
      type: "object",
      properties: {
        notes: { type: "string", description: "Brief description of handwriting style: letter formations, number styles, spacing, slant, etc." },
        confusions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              char: { type: "string", description: "What the student wrote" },
              looks_like: { type: "string", description: "What it could be mistaken for" },
            },
            required: ["char", "looks_like"],
          },
          description: "Characters that could be confused due to the student's writing style",
        },
      },
      required: ["notes", "confusions"],
      additionalProperties: false,
    },
  },
};

// ==================== HELPERS ====================
async function uploadImageToStorage(
  supabase: any,
  studentId: string,
  file: File,
  batchId: string | null,
  pageIndex: number
): Promise<{ storagePath: string; base64: string; mimeType: string }> {
  const timestamp = Date.now();
  const ext = file.name?.split(".").pop() || "jpg";
  const folder = batchId ? `${studentId}/${batchId}` : studentId;
  const storagePath = `${folder}/${timestamp}_p${pageIndex}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage
    .from("drishti-scans")
    .upload(storagePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

  const base64 = btoa(
    new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
  );

  return { storagePath, base64, mimeType: file.type || "image/jpeg" };
}

async function fetchHandwritingProfile(supabase: any, studentId: string) {
  const { data } = await supabase
    .from("student_handwriting_profiles")
    .select("*")
    .eq("student_id", studentId)
    .single();
  return data;
}

async function updateHandwritingProfile(
  supabase: any,
  lovableApiKey: string,
  studentId: string,
  base64Image: string,
  mimeType: string,
  transcription: string,
  existingProfile: any
) {
  // Only learn during first 10 scans
  if (existingProfile && existingProfile.sample_count >= 10) return;

  try {
    const hwResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: "You are analyzing a student's handwriting style. Note distinctive characteristics that could help with future recognition. Focus on: number formations (e.g., does 7 have a cross?), letter shapes that could be confused, spacing patterns, slant direction, cursive vs print style. Be concise and factual.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Here is the transcription of this student's work:\n${transcription}\n\nAnalyze their handwriting style from the image.` },
              { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64Image}` } },
            ],
          },
        ],
        tools: [HANDWRITING_ANALYSIS_TOOL],
        tool_choice: { type: "function", function: { name: "analyze_handwriting_style" } },
      }),
    });

    if (!hwResponse.ok) return;

    const hwData = await hwResponse.json();
    const hwToolCall = hwData.choices?.[0]?.message?.tool_calls?.[0];
    if (!hwToolCall?.function?.arguments) return;

    const hwAnalysis = JSON.parse(hwToolCall.function.arguments);

    if (existingProfile) {
      const existingConfusions = existingProfile.common_confusions || [];
      const newConfusions = [...existingConfusions];
      for (const c of hwAnalysis.confusions || []) {
        if (!newConfusions.some((ec: any) => ec.char === c.char && ec.looks_like === c.looks_like)) {
          newConfusions.push(c);
        }
      }

      const mergedNotes = existingProfile.handwriting_notes
        ? `${existingProfile.handwriting_notes}\n${hwAnalysis.notes}`
        : hwAnalysis.notes;

      await supabase
        .from("student_handwriting_profiles")
        .update({
          handwriting_notes: mergedNotes.slice(0, 2000),
          common_confusions: newConfusions.slice(0, 20),
          sample_count: existingProfile.sample_count + 1,
        })
        .eq("student_id", studentId);
    } else {
      await supabase
        .from("student_handwriting_profiles")
        .insert({
          student_id: studentId,
          handwriting_notes: (hwAnalysis.notes || "").slice(0, 2000),
          common_confusions: (hwAnalysis.confusions || []).slice(0, 20),
          sample_count: 1,
        });
    }
  } catch (err) {
    console.error("Handwriting profile update failed (non-critical):", err);
  }
}

// ==================== AI CALL WITH RETRY ====================
async function callAIWithRetry(
  lovableApiKey: string,
  systemPrompt: string,
  contentParts: any[],
  maxRetries = 1
): Promise<Response> {
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: contentParts },
        ],
        tools: [ANALYZE_TOOL],
        tool_choice: { type: "function", function: { name: "analyze_student_work" } },
      }),
    });

    // Don't retry rate limits or payment errors
    if (response.status === 429 || response.status === 402) {
      return response;
    }

    // Success
    if (response.ok) {
      return response;
    }

    // Server error — retry with backoff
    lastResponse = response;
    if (attempt < maxRetries) {
      const backoffMs = 1000 * Math.pow(2, attempt); // 1s, 2s
      console.warn(`AI gateway returned ${response.status}, retrying in ${backoffMs}ms...`);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }

  return lastResponse!;
}

// ==================== MAIN HANDLER ====================
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    // Auth
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);

    const { data: { user }, error: authError } = await anonClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const studentId = user.id;

    // Parse multipart form data
    const formData = await req.formData();
    const metadataStr = formData.get("metadata") as string | null;
    let metadata: any = {};
    if (metadataStr) {
      try { metadata = JSON.parse(metadataStr); } catch { /* ignore */ }
    }

    // Collect all image files
    const imageFiles: File[] = [];
    const singleFile = formData.get("file") as File | null;
    if (singleFile && singleFile.size > 0) {
      imageFiles.push(singleFile);
    }
    for (let i = 0; i < 20; i++) {
      const f = formData.get(`file_${i}`) as File | null;
      if (f && f.size > 0) imageFiles.push(f);
    }

    if (imageFiles.length === 0) {
      return new Response(JSON.stringify({ error: "No image file provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate all files
    for (const file of imageFiles) {
      if (file.size > 5 * 1024 * 1024) {
        return new Response(JSON.stringify({ error: `Image "${file.name}" must be under 5MB` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (!file.type.startsWith("image/")) {
        return new Response(JSON.stringify({ error: `"${file.name}" is not an image file` }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const isMultiPage = imageFiles.length > 1;
    const batchId = isMultiPage ? crypto.randomUUID() : null;

    // ===== PARALLEL: Upload images + fetch handwriting profile concurrently =====
    const [uploadedImages, hwProfile] = await Promise.all([
      Promise.all(imageFiles.map((file, i) =>
        uploadImageToStorage(supabase, studentId, file, batchId, i)
      )),
      fetchHandwritingProfile(supabase, studentId),
    ]);

    // Create scan events for all pages (parallel)
    const scanEventResults = await Promise.all(
      uploadedImages.map((img, i) =>
        supabase
          .from("drishti_scan_events")
          .insert({
            student_id: studentId,
            image_url: img.storagePath,
            status: "processing",
            batch_id: batchId,
            subject: metadata.subject || null,
            chapter: metadata.chapter || null,
            topic: metadata.topic || null,
            session_id: metadata.session_id || null,
            classroom_id: metadata.classroom_id || null,
          })
          .select("id")
          .single()
      )
    );

    const scanEventIds: string[] = [];
    for (const result of scanEventResults) {
      if (result.error) {
        console.error("Insert error:", result.error);
        return new Response(JSON.stringify({ error: "Failed to create scan event" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      scanEventIds.push(result.data.id);
    }

    // Build context text
    let contextText = isMultiPage
      ? `Analyze these ${imageFiles.length} pages of handwritten student work as a continuous piece.`
      : "Analyze this handwritten student work.";

    if (metadata.subject) {
      contextText += ` The student is currently studying ${metadata.subject}. Use this subject context to improve transcription accuracy and select the most specific concept_tag for this subject.`;
    }
    if (metadata.chapter) contextText += ` Chapter: ${metadata.chapter}.`;
    if (metadata.topic) contextText += ` Topic: ${metadata.topic}.`;

    // Include handwriting profile context if available
    if (hwProfile && hwProfile.handwriting_notes) {
      contextText += `\n\nSTUDENT HANDWRITING PROFILE (use to improve transcription accuracy):\n`;
      contextText += hwProfile.handwriting_notes;
      if (hwProfile.common_confusions && hwProfile.common_confusions.length > 0) {
        contextText += `\nKnown character confusions: ${JSON.stringify(hwProfile.common_confusions)}`;
      }
    }

    // Build message content with images
    const contentParts: any[] = [{ type: "text", text: contextText }];
    for (let i = 0; i < uploadedImages.length; i++) {
      if (isMultiPage) {
        contentParts.push({ type: "text", text: `--- Page ${i + 1} ---` });
      }
      contentParts.push({
        type: "image_url",
        image_url: { url: `data:${uploadedImages[i].mimeType};base64,${uploadedImages[i].base64}` },
      });
    }

    const systemPrompt = isMultiPage ? MULTI_PAGE_SYSTEM_PROMPT : DRISHTI_SYSTEM_PROMPT;

    // Call AI with retry logic
    const aiResponse = await callAIWithRetry(lovableApiKey, systemPrompt, contentParts);

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI Gateway error:", aiResponse.status, errText);

      const failStatus = aiResponse.status === 429 ? 429 : aiResponse.status === 402 ? 402 : 500;
      const failMsg = failStatus === 429
        ? "Rate limit exceeded. Please try again in a moment."
        : failStatus === 402
          ? "AI credits exhausted. Please add credits."
          : "AI analysis failed";

      for (const id of scanEventIds) {
        await supabase.from("drishti_scan_events").update({ status: "failed" }).eq("id", id);
      }

      return new Response(JSON.stringify({ error: failMsg }), {
        status: failStatus,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();

    // Extract tool call result
    let analysis: any = {};
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      try {
        analysis = JSON.parse(toolCall.function.arguments);
      } catch {
        console.error("Failed to parse tool call arguments");
        for (const id of scanEventIds) {
          await supabase.from("drishti_scan_events").update({ status: "failed" }).eq("id", id);
        }
        return new Response(JSON.stringify({ error: "Failed to parse AI response" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Fallback error_page for multi-page scans
    const errorPage = analysis.error_page || (isMultiPage && !analysis.is_correct ? 1 : null);

    const dnaMapping = mapConceptToDNA(analysis.concept_tag || "");
    const processingLatency = Date.now() - startTime;
    const finalStatus = analysis.status || (analysis.is_correct ? "correct" : "error_found");

    // Update all scan events
    for (let i = 0; i < scanEventIds.length; i++) {
      await supabase.from("drishti_scan_events").update({
        status: finalStatus,
        is_correct: analysis.is_correct ?? null,
        error_step_index: analysis.error_step_index || null,
        error_step_text: analysis.error_step_text || null,
        socratic_hint: analysis.socratic_hint || null,
        concept_tag: analysis.concept_tag || null,
        mapped_dna_point_id: analysis.is_correct ? null : dnaMapping.id,
        mapped_dna_point_name: analysis.is_correct ? null : dnaMapping.name,
        error_severity: analysis.error_severity || "medium",
        total_steps_detected: analysis.total_steps || null,
        transcription: i === 0 ? (analysis.transcription || null) : null,
        vlm_internal_solution: i === 0 ? (analysis.internal_solution || null) : null,
        processing_latency_ms: processingLatency,
        confidence: analysis.confidence || null,
        subject: analysis.subject || metadata.subject || null,
        chapter: analysis.chapter || metadata.chapter || null,
        topic: analysis.topic || metadata.topic || null,
      }).eq("id", scanEventIds[i]);
    }

    // DNA update for errors
    if (!analysis.is_correct && analysis.concept_tag) {
      await supabase.from("drishti_dna_logs").insert({
        scan_event_id: scanEventIds[0],
        student_id: studentId,
        dna_point_id: dnaMapping.id,
        dna_point_name: dnaMapping.name,
        concept_tag: analysis.concept_tag,
        misconception_type: analysis.error_severity || "medium",
        mastery_score_change: -0.05,
      });

      // Use direct fetch instead of supabase.functions.invoke for reliability
      try {
        await fetch(`${supabaseUrl}/functions/v1/learning-dna-engine`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceRoleKey}`,
            "Content-Type": "application/json",
            apikey: serviceRoleKey,
          },
          body: JSON.stringify({
            action: "update",
            student_id: studentId,
            event: {
              event_type: "error_pattern",
              event_source: "drishti_scan",
              subject: analysis.subject || metadata.subject,
              topic: analysis.topic || metadata.topic,
              event_data: {
                scan_event_id: scanEventIds[0],
                concept_tag: analysis.concept_tag,
                dna_point_id: dnaMapping.id,
                dna_point_name: dnaMapping.name,
                severity: analysis.error_severity || "medium",
              },
            },
          }),
        });
      } catch (dnaError) {
        console.error("DNA engine update failed (non-critical):", dnaError);
      }
    }

    // Update handwriting profile (fire and forget, non-blocking)
    if (analysis.transcription && uploadedImages.length > 0) {
      updateHandwritingProfile(
        supabase,
        lovableApiKey,
        studentId,
        uploadedImages[0].base64,
        uploadedImages[0].mimeType,
        analysis.transcription,
        hwProfile
      ).catch((err) => console.error("Handwriting profile update error:", err));
    }

    // Return response
    return new Response(
      JSON.stringify({
        scanEventId: scanEventIds[0],
        batchId,
        isMultiPage,
        pageCount: imageFiles.length,
        isCorrect: analysis.is_correct ?? false,
        status: finalStatus,
        errorStepIndex: analysis.error_step_index || 0,
        errorStepText: analysis.error_step_text || null,
        errorPage,
        socraticHint: analysis.socratic_hint || "",
        conceptTag: analysis.concept_tag || null,
        mappedDNAPoint: analysis.is_correct ? null : dnaMapping.id,
        mappedDNAPointName: analysis.is_correct ? null : dnaMapping.name,
        subject: analysis.subject || metadata.subject || null,
        chapter: analysis.chapter || metadata.chapter || null,
        topic: analysis.topic || metadata.topic || null,
        totalSteps: analysis.total_steps || 0,
        transcription: analysis.transcription || null,
        confidence: analysis.confidence || 0,
        processingLatencyMs: processingLatency,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Drishti scan error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
