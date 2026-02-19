import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Basic word-overlap similarity (Jaccard on word sets)
function computeBasicSimilarity(text1: string, text2: string): number {
  if (!text1 || !text2) return 0;
  const words1 = new Set(text1.toLowerCase().replace(/[^\w\s]/g, "").split(/\s+/).filter(Boolean));
  const words2 = new Set(text2.toLowerCase().replace(/[^\w\s]/g, "").split(/\s+/).filter(Boolean));
  if (words1.size === 0 && words2.size === 0) return 100;
  if (words1.size === 0 || words2.size === 0) return 0;
  let intersection = 0;
  for (const w of words1) {
    if (words2.has(w)) intersection++;
  }
  const union = new Set([...words1, ...words2]).size;
  return Math.round((intersection / union) * 100);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { homework_id } = await req.json();
    if (!homework_id) {
      return new Response(JSON.stringify({ error: "homework_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create the check record
    const { data: checkRecord, error: checkErr } = await supabase
      .from("homework_plagiarism_checks")
      .insert({
        homework_id,
        initiated_by: user.id,
        status: "processing",
      })
      .select()
      .single();

    if (checkErr) throw checkErr;

    // Fetch all submissions for this homework
    const { data: submissions, error: subErr } = await supabase
      .from("homework_submissions")
      .select("id, student_id, answer_text, status")
      .eq("homework_id", homework_id)
      .in("status", ["submitted", "ai_graded", "teacher_reviewed"]);

    if (subErr) throw subErr;

    if (!submissions || submissions.length < 2) {
      await supabase.from("homework_plagiarism_checks").update({
        status: "completed",
        total_submissions_checked: submissions?.length || 0,
        flagged_pairs: 0,
        results: [],
        completed_at: new Date().toISOString(),
      }).eq("id", checkRecord.id);

      return new Response(JSON.stringify({
        check_id: checkRecord.id,
        flagged_pairs: [],
        message: "Not enough submissions to compare",
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Extract text answers per student (skip MCQ/true_false)
    interface StudentAnswers {
      student_id: string;
      answers: { question_id: string; text: string }[];
      raw_text: string;
    }

    const studentAnswers: StudentAnswers[] = [];
    for (const sub of submissions) {
      if (!sub.answer_text) continue;
      let texts: { question_id: string; text: string }[] = [];
      let rawText = "";

      try {
        const parsed = JSON.parse(sub.answer_text);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].question_id) {
          // Structured: only compare text-based answers
          for (const a of parsed) {
            if (["mcq", "true_false"].includes(a.type)) continue;
            if (a.student_answer && a.student_answer.trim().length > 10) {
              texts.push({ question_id: a.question_id, text: a.student_answer });
              rawText += " " + a.student_answer;
            }
          }
        } else {
          rawText = sub.answer_text;
          texts.push({ question_id: "full", text: sub.answer_text });
        }
      } catch {
        rawText = sub.answer_text;
        texts.push({ question_id: "full", text: sub.answer_text });
      }

      if (rawText.trim().length > 10) {
        studentAnswers.push({ student_id: sub.student_id, answers: texts, raw_text: rawText.trim() });
      }
    }

    if (studentAnswers.length < 2) {
      await supabase.from("homework_plagiarism_checks").update({
        status: "completed",
        total_submissions_checked: studentAnswers.length,
        flagged_pairs: 0,
        results: [],
        completed_at: new Date().toISOString(),
      }).eq("id", checkRecord.id);

      return new Response(JSON.stringify({
        check_id: checkRecord.id,
        flagged_pairs: [],
        message: "Not enough text-based answers to compare",
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Pass 1: compute basic similarity for all pairs
    interface PairCandidate {
      student_a: string;
      student_b: string;
      basic_similarity: number;
      text_a: string;
      text_b: string;
    }

    const candidates: PairCandidate[] = [];
    for (let i = 0; i < studentAnswers.length; i++) {
      for (let j = i + 1; j < studentAnswers.length; j++) {
        const sim = computeBasicSimilarity(studentAnswers[i].raw_text, studentAnswers[j].raw_text);
        if (sim > 40) {
          candidates.push({
            student_a: studentAnswers[i].student_id,
            student_b: studentAnswers[j].student_id,
            basic_similarity: sim,
            text_a: studentAnswers[i].raw_text.slice(0, 2000),
            text_b: studentAnswers[j].raw_text.slice(0, 2000),
          });
        }
      }
    }

    // Pass 2: AI analysis for high-similarity candidates (max 10 pairs to avoid timeout)
    const pairsToCheck = candidates.slice(0, 10);
    const flaggedResults: any[] = [];

    for (const pair of pairsToCheck) {
      try {
        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              {
                role: "system",
                content: `You are a plagiarism detection expert. Compare two student homework answers and determine if they were likely copied. Use the analyze_similarity tool to return results.`,
              },
              {
                role: "user",
                content: `Compare these two student answers for a homework assignment:\n\n--- Student A ---\n${pair.text_a}\n\n--- Student B ---\n${pair.text_b}\n\nAnalyze the similarity. Consider: identical phrasing, same unusual mistakes, same sentence structure, paraphrasing patterns.`,
              },
            ],
            tools: [
              {
                type: "function",
                function: {
                  name: "analyze_similarity",
                  description: "Return plagiarism analysis results",
                  parameters: {
                    type: "object",
                    properties: {
                      similarity_score: { type: "number", description: "Similarity score 0-100" },
                      reasoning: { type: "string", description: "Brief explanation of similarity findings" },
                      matching_sections: {
                        type: "array",
                        items: { type: "string" },
                        description: "List of matching phrases or sections",
                      },
                      verdict: { type: "string", enum: ["no_plagiarism", "suspicious", "likely_copied"], description: "Overall verdict" },
                    },
                    required: ["similarity_score", "reasoning", "verdict"],
                    additionalProperties: false,
                  },
                },
              },
            ],
            tool_choice: { type: "function", function: { name: "analyze_similarity" } },
          }),
        });

        if (!aiResponse.ok) {
          console.error("AI error for pair:", aiResponse.status);
          // If rate limited, still include basic similarity
          if (pair.basic_similarity >= 70) {
            flaggedResults.push({
              student_a_id: pair.student_a,
              student_b_id: pair.student_b,
              similarity_score: pair.basic_similarity,
              reasoning: "High word overlap detected (AI analysis unavailable)",
              matching_sections: [],
              verdict: "suspicious",
              text_a: pair.text_a,
              text_b: pair.text_b,
            });
          }
          continue;
        }

        const aiData = await aiResponse.json();
        const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];

        if (toolCall?.function?.arguments) {
          const result = JSON.parse(toolCall.function.arguments);
          if (result.similarity_score >= 70) {
            flaggedResults.push({
              student_a_id: pair.student_a,
              student_b_id: pair.student_b,
              similarity_score: result.similarity_score,
              reasoning: result.reasoning,
              matching_sections: result.matching_sections || [],
              verdict: result.verdict,
              text_a: pair.text_a,
              text_b: pair.text_b,
            });
          }
        }
      } catch (e) {
        console.error("Error analyzing pair:", e);
        // Fall back to basic similarity for very high matches
        if (pair.basic_similarity >= 80) {
          flaggedResults.push({
            student_a_id: pair.student_a,
            student_b_id: pair.student_b,
            similarity_score: pair.basic_similarity,
            reasoning: "Very high word overlap detected",
            matching_sections: [],
            verdict: "suspicious",
            text_a: pair.text_a,
            text_b: pair.text_b,
          });
        }
      }
    }

    // Update check record
    await supabase.from("homework_plagiarism_checks").update({
      status: "completed",
      total_submissions_checked: studentAnswers.length,
      flagged_pairs: flaggedResults.length,
      results: flaggedResults,
      completed_at: new Date().toISOString(),
    }).eq("id", checkRecord.id);

    return new Response(JSON.stringify({
      check_id: checkRecord.id,
      total_checked: studentAnswers.length,
      flagged_pairs: flaggedResults,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (e) {
    console.error("check-homework-plagiarism error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
