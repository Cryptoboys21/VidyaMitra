import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { subject, chapter, topic, grade_level, num_questions, difficulty, question_types } = await req.json();

    if (!subject || !num_questions) {
      return new Response(JSON.stringify({ error: "subject and num_questions are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableApiKey) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    // Verify auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const allowedTypes = question_types?.length > 0
      ? question_types
      : ["short_answer", "long_answer", "mcq", "true_false", "fill_in_blank"];

    const systemPrompt = `You are an expert teacher creating homework questions for students.
Generate exactly ${num_questions} questions for the following:
- Subject: ${subject}
${chapter ? `- Chapter: ${chapter}` : ""}
${topic ? `- Topic: ${topic}` : ""}
${grade_level ? `- Grade Level: ${grade_level}` : ""}
- Difficulty: ${difficulty || "medium"}
- Allowed question types: ${allowedTypes.join(", ")}

Rules:
- Each question must be clear, educational, and age-appropriate
- For MCQ questions, provide exactly 4 options and specify the correct_answer as the option letter (A, B, C, or D)
- For true_false, the correct_answer should be "True" or "False"
- Assign appropriate marks: MCQ/true_false = 2 marks, fill_in_blank/short_answer = 5 marks, long_answer = 10 marks
- Mix question types from the allowed types
- Questions should test understanding, not just memorization`;

    const userPrompt = `Generate ${num_questions} homework questions now. Use the generate_homework_questions tool to return them.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_homework_questions",
              description: "Return structured homework questions",
              parameters: {
                type: "object",
                properties: {
                  questions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        id: { type: "string", description: "Unique question id like q1, q2, etc." },
                        question_text: { type: "string", description: "The question text" },
                        marks: { type: "number", description: "Marks for this question" },
                        type: {
                          type: "string",
                          enum: ["short_answer", "long_answer", "mcq", "true_false", "fill_in_blank"],
                        },
                        options: {
                          type: "array",
                          items: { type: "string" },
                          description: "Options for MCQ questions (4 options labeled A, B, C, D)",
                        },
                        correct_answer: {
                          type: "string",
                          description: "Correct answer for MCQ (A/B/C/D) or true_false (True/False)",
                        },
                      },
                      required: ["id", "question_text", "marks", "type"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["questions"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "generate_homework_questions" } },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await response.text();
      console.error("AI error:", status, errText);
      throw new Error("AI generation failed");
    }

    const aiData = await response.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      // Fallback: try parsing from content
      const content = aiData.choices?.[0]?.message?.content || "";
      console.error("No tool call in response, content:", content);
      throw new Error("AI did not return structured questions");
    }

    const parsed = JSON.parse(toolCall.function.arguments);
    const questions = parsed.questions || [];

    // Validate and clean questions
    const cleanedQuestions = questions.map((q: any, idx: number) => ({
      id: q.id || `q${idx + 1}`,
      question_text: q.question_text || "",
      marks: q.marks || 5,
      type: q.type || "short_answer",
      ...(q.type === "mcq" && q.options ? { options: q.options } : {}),
      ...(q.correct_answer ? { correct_answer: q.correct_answer } : {}),
    }));

    return new Response(
      JSON.stringify({ success: true, questions: cleanedQuestions }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-homework error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
