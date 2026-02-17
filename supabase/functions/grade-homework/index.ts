import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision, createImageAwareUserContent } from "../_shared/imageProcessing.ts";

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
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    // Verify caller is authenticated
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

    // Fetch submission + homework details
    const { data: submission, error: subErr } = await supabase
      .from("homework_submissions")
      .select("*, homework_assignments(*)")
      .eq("id", submission_id)
      .single();

    if (subErr || !submission) {
      return new Response(JSON.stringify({ error: "Submission not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const hw = submission.homework_assignments;
    const submissionType = submission.submission_type || "online";

    // Build AI grading prompt
    const systemPrompt = `You are an expert teacher grading student homework. 
Grade the following student answer on a scale of 0-100.
Provide detailed, constructive feedback in 3-5 sentences.
Be encouraging but honest about areas for improvement.
Return your response as JSON: { "grade": <number 0-100>, "feedback": "<string>" }`;

    let messages: any[];

    if (submissionType === "paper_upload") {
      // Vision-based grading for paper uploads
      const paperUrls: string[] = submission.paper_image_urls || [];
      
      if (paperUrls.length === 0) {
        return new Response(JSON.stringify({ error: "No paper images found" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      console.log(`Processing ${paperUrls.length} paper images for grading`);

      // Process all images
      const imageContents: any[] = [];
      for (const imgPath of paperUrls) {
        const imageContent = await processImageForVision(imgPath, supabaseUrl, serviceRoleKey);
        if (imageContent) {
          imageContents.push(imageContent);
        }
      }

      if (imageContents.length === 0) {
        return new Response(JSON.stringify({ error: "Failed to process paper images" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const userPromptText = `Subject: ${hw.subject}
Homework Title: ${hw.title}
Description: ${hw.description}
${hw.instructions ? `Instructions: ${hw.instructions}` : ""}
Maximum Marks: ${hw.max_marks}

The student has submitted ${imageContents.length} page(s) of handwritten/printed paper homework.
Please read the content from the images carefully, grade the work on a scale of 0-100, and provide detailed feedback.
Return JSON only: { "grade": <number 0-100>, "feedback": "<string>" }`;

      // Build multimodal content array
      const userContent: any[] = [
        { type: "text", text: userPromptText },
        ...imageContents,
      ];

      messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ];
    } else {
      // Text-based grading (existing logic)
      const userPrompt = `Subject: ${hw.subject}
Homework Title: ${hw.title}
Description: ${hw.description}
${hw.instructions ? `Instructions: ${hw.instructions}` : ""}
Maximum Marks: ${hw.max_marks}

Student's Answer:
${submission.answer_text}

Grade this answer and provide feedback. Return JSON only.`;

      messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ];
    }

    // Call Lovable AI
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages,
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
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
      const errText = await aiResponse.text();
      console.error("AI error:", status, errText);
      throw new Error("AI grading failed");
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "";

    // Parse grade and feedback from AI response
    let grade = 0;
    let feedback = "Unable to parse AI feedback.";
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

    // Scale grade to max_marks
    const scaledGrade = Math.round((grade / 100) * hw.max_marks);

    // Update submission with AI grade
    const { error: updateErr } = await supabase
      .from("homework_submissions")
      .update({
        ai_grade: scaledGrade,
        ai_feedback: feedback,
        ai_graded_at: new Date().toISOString(),
        status: "ai_graded",
      })
      .eq("id", submission_id);

    if (updateErr) throw updateErr;

    return new Response(
      JSON.stringify({ success: true, grade: scaledGrade, feedback, max_marks: hw.max_marks }),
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
