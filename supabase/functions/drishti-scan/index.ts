import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ==================== DNA MAPPING ====================
// Maps VLM concept tags to existing 127-point Learning DNA pattern IDs
const CONCEPT_TO_DNA: Record<string, { id: number; name: string; category: string }> = {
  sign_distribution_error: { id: 83, name: "math_algebra", category: "performance" },
  arithmetic_calculation: { id: 14, name: "careless_calc", category: "error_mastery" },
  fraction_simplification: { id: 83, name: "math_algebra", category: "performance" },
  exponent_rule_misapplication: { id: 83, name: "math_algebra", category: "performance" },
  equation_balancing: { id: 28, name: "sequencing_error", category: "error_mastery" },
  variable_isolation: { id: 83, name: "math_algebra", category: "performance" },
  unit_conversion: { id: 31, name: "unit_conversion", category: "error_mastery" },
  formula_misapplication: { id: 20, name: "procedural_memory_weak", category: "cognitive" },
  geometric_property_error: { id: 84, name: "math_geometry", category: "performance" },
  trigonometric_identity: { id: 84, name: "math_geometry", category: "performance" },
  derivative_rule: { id: 85, name: "math_calculus", category: "performance" },
  integration_technique: { id: 85, name: "math_calculus", category: "performance" },
  chemical_equation_balancing: { id: 93, name: "chemistry_organic", category: "performance" },
  stoichiometry_error: { id: 94, name: "chemistry_inorganic", category: "performance" },
  organic_mechanism: { id: 93, name: "chemistry_organic", category: "performance" },
  nomenclature_error: { id: 93, name: "chemistry_organic", category: "performance" },
  diagram_interpretation: { id: 22, name: "visual_spatial_weak", category: "cognitive" },
  graph_reading: { id: 22, name: "visual_spatial_weak", category: "cognitive" },
  data_table: { id: 22, name: "visual_spatial_weak", category: "cognitive" },
  significant_figures: { id: 14, name: "careless_calc", category: "error_mastery" },
  grammar_error: { id: 111, name: "english_grammar", category: "performance" },
  sentence_structure: { id: 111, name: "english_grammar", category: "performance" },
  vocabulary_usage: { id: 112, name: "english_vocabulary", category: "performance" },
  comprehension_inference: { id: 23, name: "inference_weak", category: "cognitive" },
  factual_recall: { id: 24, name: "rapid_forgetting", category: "cognitive" },
  chronological_error: { id: 28, name: "sequencing_error", category: "error_mastery" },
  cause_effect: { id: 23, name: "inference_weak", category: "cognitive" },
  analytical_reasoning: { id: 13, name: "conceptual_misunderstanding", category: "cognitive" },
};

const DEFAULT_DNA = { id: 13, name: "conceptual_misunderstanding", category: "cognitive" };

function mapConceptToDNA(conceptTag: string) {
  if (!conceptTag) return DEFAULT_DNA;
  const normalized = conceptTag.toLowerCase().replace(/\s+/g, "_");
  // Direct match
  if (CONCEPT_TO_DNA[normalized]) return CONCEPT_TO_DNA[normalized];
  // Partial match
  for (const [key, val] of Object.entries(CONCEPT_TO_DNA)) {
    if (normalized.includes(key) || key.includes(normalized)) return val;
  }
  return DEFAULT_DNA;
}

// ==================== SYSTEM PROMPT ====================
const DRISHTI_SYSTEM_PROMPT = `You are the VidyaMitra Drishti Cognitive Tutor. You are analyzing handwritten student work.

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

ERROR CATEGORIES (use these as concept_tag):
- sign_distribution_error, arithmetic_calculation, fraction_simplification, exponent_rule_misapplication
- equation_balancing, variable_isolation, unit_conversion, formula_misapplication
- geometric_property_error, trigonometric_identity, derivative_rule, integration_technique
- chemical_equation_balancing, stoichiometry_error, organic_mechanism, nomenclature_error
- diagram_interpretation, graph_reading, data_table, significant_figures
- grammar_error, sentence_structure, vocabulary_usage, comprehension_inference
- factual_recall, chronological_error, cause_effect, analytical_reasoning
- Any other specific concept tag that accurately describes the error

SOCRATIC HINT GUIDELINES:
- Point to the exact step number where the error is
- Ask a question that makes the student reconsider that step
- Reference the specific concept they misapplied
- Be encouraging -- frame it as "almost there" not "you're wrong"
- Maximum 3 sentences`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    // Auth: extract user from Bearer token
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
    const imageFile = formData.get("file") as File | null;
    const metadataStr = formData.get("metadata") as string | null;
    let metadata: any = {};
    if (metadataStr) {
      try { metadata = JSON.parse(metadataStr); } catch { /* ignore */ }
    }

    if (!imageFile) {
      return new Response(JSON.stringify({ error: "No image file provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate file
    if (imageFile.size > 5 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: "Image must be under 5MB" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!imageFile.type.startsWith("image/")) {
      return new Response(JSON.stringify({ error: "Only image files are accepted" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Upload image to storage
    const timestamp = Date.now();
    const ext = imageFile.name?.split(".").pop() || "jpg";
    const storagePath = `${studentId}/${timestamp}.${ext}`;

    const arrayBuffer = await imageFile.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("drishti-scans")
      .upload(storagePath, arrayBuffer, {
        contentType: imageFile.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(JSON.stringify({ error: "Failed to upload image" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create initial scan event with status=processing
    const { data: scanEvent, error: insertError } = await supabase
      .from("drishti_scan_events")
      .insert({
        student_id: studentId,
        image_url: storagePath,
        status: "processing",
        subject: metadata.subject || null,
        chapter: metadata.chapter || null,
        topic: metadata.topic || null,
        session_id: metadata.session_id || null,
        classroom_id: metadata.classroom_id || null,
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(JSON.stringify({ error: "Failed to create scan event" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const scanEventId = scanEvent.id;

    // Convert image to base64 for VLM
    const base64Image = btoa(
      new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
    );
    const mimeType = imageFile.type || "image/jpeg";

    // Build context text
    let contextText = "Analyze this handwritten student work.";
    if (metadata.subject) contextText += ` Subject context: ${metadata.subject}.`;
    if (metadata.chapter) contextText += ` Chapter: ${metadata.chapter}.`;
    if (metadata.topic) contextText += ` Topic: ${metadata.topic}.`;

    // Call Lovable AI Gateway with Gemini 2.5 Pro (vision + reasoning)
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: DRISHTI_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: contextText },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64Image}` },
              },
            ],
          },
        ],
        tools: [
          {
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
                },
                required: ["is_correct", "socratic_hint", "transcription", "internal_solution", "confidence", "status", "total_steps"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "analyze_student_work" } },
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI Gateway error:", aiResponse.status, errText);

      // Handle rate limits
      if (aiResponse.status === 429) {
        await supabase.from("drishti_scan_events").update({ status: "failed" }).eq("id", scanEventId);
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        await supabase.from("drishti_scan_events").update({ status: "failed" }).eq("id", scanEventId);
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("drishti_scan_events").update({ status: "failed" }).eq("id", scanEventId);
      return new Response(JSON.stringify({ error: "AI analysis failed" }), {
        status: 500,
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
        await supabase.from("drishti_scan_events").update({ status: "failed" }).eq("id", scanEventId);
        return new Response(JSON.stringify({ error: "Failed to parse AI response" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Map concept tag to DNA pattern
    const dnaMapping = mapConceptToDNA(analysis.concept_tag || "");
    const processingLatency = Date.now() - startTime;

    // Determine final status
    const finalStatus = analysis.status || (analysis.is_correct ? "correct" : "error_found");

    // Update scan event with results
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
      transcription: analysis.transcription || null,
      vlm_internal_solution: analysis.internal_solution || null,
      processing_latency_ms: processingLatency,
      confidence: analysis.confidence || null,
      subject: analysis.subject || metadata.subject || null,
      chapter: analysis.chapter || metadata.chapter || null,
      topic: analysis.topic || metadata.topic || null,
    }).eq("id", scanEventId);

    // If error found, insert DNA log and update Learning DNA
    if (!analysis.is_correct && analysis.concept_tag) {
      // Insert DNA log
      await supabase.from("drishti_dna_logs").insert({
        scan_event_id: scanEventId,
        student_id: studentId,
        dna_point_id: dnaMapping.id,
        dna_point_name: dnaMapping.name,
        concept_tag: analysis.concept_tag,
        misconception_type: analysis.error_severity || "medium",
        mastery_score_change: -0.05, // Small penalty for error
      });

      // Update Learning DNA engine (fire and forget)
      try {
        await supabase.functions.invoke("learning-dna-engine", {
          body: {
            student_id: studentId,
            event_type: "error_pattern",
            event_data: {
              source: "drishti_scan",
              scan_event_id: scanEventId,
              concept_tag: analysis.concept_tag,
              subject: analysis.subject || metadata.subject,
              topic: analysis.topic || metadata.topic,
              dna_point_id: dnaMapping.id,
              dna_point_name: dnaMapping.name,
              severity: analysis.error_severity || "medium",
            },
          },
        });
      } catch (dnaError) {
        console.error("DNA engine update failed (non-critical):", dnaError);
      }
    }

    // Return structured response
    return new Response(
      JSON.stringify({
        scanEventId,
        isCorrect: analysis.is_correct ?? false,
        status: finalStatus,
        errorStepIndex: analysis.error_step_index || 0,
        errorStepText: analysis.error_step_text || null,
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
