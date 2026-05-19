import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision } from "../_shared/imageProcessing.ts";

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
    const { submission_id } = await req.json();
    if (!submission_id) {
      return new Response(JSON.stringify({ error: "submission_id required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: submission, error: subErr } = await supabase
      .from("homework_submissions")
      .select("*, homework_assignments(*)")
      .eq("id", submission_id)
      .single();

    if (subErr || !submission) {
      return new Response(JSON.stringify({ error: "Submission not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SECURITY: Authorize the caller. Only the submitting student, the assigning
    // teacher, the classroom's teachers, or an admin may trigger AI grading.
    const hwForAuth = submission.homework_assignments;
    const isStudentOwner = submission.student_id === user.id;
    const isAssigningTeacher = hwForAuth?.teacher_id === user.id;

    let isClassroomTeacher = false;
    let isAdmin = false;
    if (!isStudentOwner && !isAssigningTeacher && hwForAuth?.classroom_id) {
      const { data: ctRow } = await supabase
        .from("classroom_teachers")
        .select("teacher_id")
        .eq("classroom_id", hwForAuth.classroom_id)
        .eq("teacher_id", user.id)
        .eq("is_active", true)
        .maybeSingle();
      isClassroomTeacher = !!ctRow;
    }
    if (!isStudentOwner && !isAssigningTeacher && !isClassroomTeacher) {
      const { data: adminRow } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      isAdmin = !!adminRow;
    }

    if (!isStudentOwner && !isAssigningTeacher && !isClassroomTeacher && !isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }


    const hw = submission.homework_assignments;
    const submissionType = submission.submission_type || "online";

    // Check if answer_text is structured JSON (question-based)
    let isStructured = false;
    let structuredAnswers: any[] = [];
    if (submission.answer_text) {
      try {
        const parsed = JSON.parse(submission.answer_text);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].question_id) {
          isStructured = true;
          structuredAnswers = parsed;
        }
      } catch {
        // Not JSON, treat as plain text
      }
    }

    let messages: any[];

    if (submissionType === "paper_upload") {
      // Vision-based grading for paper uploads
      const paperUrls: string[] = submission.paper_image_urls || [];
      if (paperUrls.length === 0) {
        return new Response(JSON.stringify({ error: "No paper images found" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const imageContents: any[] = [];
      for (const imgPath of paperUrls) {
        const imageContent = await processImageForVision(imgPath, supabaseUrl, serviceRoleKey);
        if (imageContent) imageContents.push(imageContent);
      }

      if (imageContents.length === 0) {
        return new Response(JSON.stringify({ error: "Failed to process paper images" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const userContent: any[] = [
        { type: "text", text: `Subject: ${hw.subject}\nHomework: ${hw.title}\nDescription: ${hw.description}\n${hw.instructions ? `Instructions: ${hw.instructions}\n` : ""}Max Marks: ${hw.max_marks}\n\nGrade the paper homework (0-100) and provide feedback.\nReturn JSON: { "grade": <number>, "feedback": "<string>" }` },
        ...imageContents,
      ];

      messages = [
        { role: "system", content: "You are an expert teacher grading student homework. Grade on a scale of 0-100. Provide constructive feedback. Return JSON only: { \"grade\": <number>, \"feedback\": \"<string>\" }" },
        { role: "user", content: userContent },
      ];
    } else if (isStructured) {
      // Structured question-based grading
      const questionsForGrading = structuredAnswers.map((a, i) => {
        let qBlock = `Question ${i + 1} (${a.marks} marks, ${a.type}): ${a.question_text}\nStudent Answer: ${a.student_answer || "(no answer)"}`;
        if (a.correct_answer) qBlock += `\nCorrect Answer: ${a.correct_answer}`;
        return qBlock;
      }).join("\n\n");

      const systemPrompt = `You are an expert teacher grading student homework question by question.
For each question, provide a score (0 to the question's max marks) and brief feedback.
For MCQ and true_false questions with a correct_answer provided, grade strictly: full marks if correct, 0 if wrong.
Return your response using the grade_structured_homework tool.`;

      messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Subject: ${hw.subject}\nHomework: ${hw.title}\n${hw.instructions ? `Grading Instructions: ${hw.instructions}\n` : ""}\n${questionsForGrading}\n\nGrade each question now.` },
      ];
    } else {
      // Plain text grading
      messages = [
        { role: "system", content: "You are an expert teacher grading student homework. Grade on a scale of 0-100. Provide constructive feedback in 3-5 sentences. Return JSON only: { \"grade\": <number>, \"feedback\": \"<string>\" }" },
        { role: "user", content: `Subject: ${hw.subject}\nHomework: ${hw.title}\nDescription: ${hw.description}\n${hw.instructions ? `Instructions: ${hw.instructions}\n` : ""}Max Marks: ${hw.max_marks}\n\nStudent's Answer:\n${submission.answer_text}\n\nGrade this answer. Return JSON only.` },
      ];
    }

    // Build request body
    const requestBody: any = {
      model: "google/gemini-3-flash-preview",
      messages,
    };

    // Add tool calling for structured grading
    if (isStructured) {
      requestBody.tools = [
        {
          type: "function",
          function: {
            name: "grade_structured_homework",
            description: "Grade each question individually and return per-question scores and feedback",
            parameters: {
              type: "object",
              properties: {
                question_grades: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      question_id: { type: "string" },
                      score: { type: "number", description: "Score awarded (0 to max marks)" },
                      max_marks: { type: "number" },
                      feedback: { type: "string", description: "Brief feedback for this question" },
                      is_correct: { type: "boolean" },
                    },
                    required: ["question_id", "score", "max_marks", "feedback", "is_correct"],
                    additionalProperties: false,
                  },
                },
                total_grade: { type: "number", description: "Total score as percentage 0-100" },
                overall_feedback: { type: "string", description: "Overall summary feedback" },
              },
              required: ["question_grades", "total_grade", "overall_feedback"],
              additionalProperties: false,
            },
          },
        },
      ];
      requestBody.tool_choice = { type: "function", function: { name: "grade_structured_homework" } };
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const errText = await aiResponse.text();
      console.error("AI error:", status, errText);
      throw new Error("AI grading failed");
    }

    const aiData = await aiResponse.json();

    let grade = 0;
    let feedback = "Unable to parse AI feedback.";
    let structuredFeedback: any = null;

    if (isStructured) {
      // Parse tool call response
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        try {
          const parsed = JSON.parse(toolCall.function.arguments);
          grade = Math.min(100, Math.max(0, Number(parsed.total_grade) || 0));
          feedback = parsed.overall_feedback || feedback;
          structuredFeedback = parsed;
        } catch (e) {
          console.error("Failed to parse structured grading:", e);
        }
      }
    } else {
      // Parse plain text/JSON response
      const content = aiData.choices?.[0]?.message?.content || "";
      try {
        const jsonMatch = content.match(/\{[\s\S]*"grade"[\s\S]*"feedback"[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          grade = Math.min(100, Math.max(0, Number(parsed.grade) || 0));
          feedback = parsed.feedback || feedback;
        }
      } catch (e) {
        console.error("Failed to parse AI response:", content);
        const numMatch = content.match(/\b(\d{1,3})\b/);
        if (numMatch) grade = Math.min(100, Number(numMatch[1]));
        feedback = content.slice(0, 500);
      }
    }

    const scaledGrade = Math.round((grade / 100) * hw.max_marks);

    // Store structured feedback as JSON string in ai_feedback
    const feedbackToStore = structuredFeedback
      ? JSON.stringify(structuredFeedback)
      : feedback;

    const { error: updateErr } = await supabase
      .from("homework_submissions")
      .update({
        ai_grade: scaledGrade,
        ai_feedback: feedbackToStore,
        ai_graded_at: new Date().toISOString(),
        status: "ai_graded",
      })
      .eq("id", submission_id);

    if (updateErr) throw updateErr;

    return new Response(
      JSON.stringify({ success: true, grade: scaledGrade, feedback: feedbackToStore, max_marks: hw.max_marks }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("grade-homework error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
