import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      subject,
      topic,
      difficulty = 'medium',
      questionType = 'mains_short', // mains_short, mains_long, essay, prelims_mcq
      count = 5,
      includeCurrentAffairs = true
    } = await req.json();

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Fetch student's weak areas from past performance
    const { data: pastAnswers } = await supabase
      .from('upsc_answer_practice')
      .select('question_text, overall_score, missing_points')
      .eq('student_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    const weakAreas = pastAnswers
      ?.filter(a => a.overall_score < 60)
      .flatMap(a => a.missing_points || [])
      .slice(0, 5) || [];

    // Get recent current affairs if requested
    let currentAffairsContext = '';
    if (includeCurrentAffairs) {
      const { data: recentAffairs } = await supabase
        .from('upsc_current_affairs')
        .select('title, summary, syllabus_topics')
        .contains('syllabus_topics', [topic])
        .order('published_date', { ascending: false })
        .limit(5);

      if (recentAffairs && recentAffairs.length > 0) {
        currentAffairsContext = `\n\n**Recent Current Affairs to integrate**:\n${recentAffairs
          .map(ca => `- ${ca.title}: ${ca.summary}`)
          .join('\n')}`;
      }
    }

    // Fetch some PYQs for pattern reference
    const { data: pyqs } = await supabase
      .from('upsc_question_bank')
      .select('question_text, year, marks')
      .eq('subject', subject)
      .eq('is_pyq', true)
      .order('year', { ascending: false })
      .limit(5);

    const pyqContext = pyqs && pyqs.length > 0
      ? `\n\n**Previous Year Questions (for pattern reference)**:\n${pyqs
          .map(q => `- (${q.year}, ${q.marks}M) ${q.question_text}`)
          .join('\n')}`
      : '';

    // Determine word limit and marks based on question type
    const questionSpecs = {
      mains_short: { wordLimit: 150, marks: 10, description: '150-word answer questions' },
      mains_long: { wordLimit: 250, marks: 15, description: '250-word answer questions' },
      essay: { wordLimit: 1000, marks: 250, description: 'Essay questions (1000-1250 words)' },
      prelims_mcq: { wordLimit: null, marks: 2, description: 'Multiple Choice Questions with 4 options' }
    };

    const specs = questionSpecs[questionType as keyof typeof questionSpecs];

    const generationPrompt = `You are an expert UPSC question paper setter with deep knowledge of UPSC examination patterns and recent trends.

**Task**: Generate ${count} high-quality ${specs.description} for UPSC Civil Services Examination.

**Subject**: ${subject}
**Topic**: ${topic}
**Difficulty**: ${difficulty}
**Question Type**: ${questionType}
**Marks**: ${specs.marks} per question
${specs.wordLimit ? `**Word Limit**: ${specs.wordLimit} words` : ''}

${weakAreas.length > 0 ? `**Student's Weak Areas (focus on these)**:\n${weakAreas.map(w => `- ${w}`).join('\n')}\n` : ''}
${currentAffairsContext}
${pyqContext}

**Question Generation Guidelines**:

1. **UPSC Pattern Adherence**:
   - Follow recent UPSC question paper patterns (2020-2024)
   - Use appropriate command words (Analyze, Discuss, Examine, Critically evaluate, Comment)
   - Frame questions that test analytical ability, not just factual recall

2. **Multi-Dimensional Coverage**:
   - Questions should require social, economic, political, ethical analysis
   - Include questions that need current affairs integration
   - Mix conceptual understanding with application

3. **Current Affairs Integration** (if provided):
   - Weave recent events naturally into questions
   - Connect current issues to syllabus topics

4. **Difficulty Calibration**:
   - Easy: Straightforward conceptual questions
   - Medium: Questions requiring linkages and examples
   - Hard: Questions needing critical analysis and multi-faceted approach

${questionType === 'prelims_mcq' ? `
5. **MCQ Specific Guidelines**:
   - 4 options (A, B, C, D)
   - Options should be plausible, not obviously wrong
   - Test conceptual clarity, not just factual memory
   - Include statement-based questions (1, 2, 1 and 2, Neither)
   - Provide explanation for correct answer
` : `
5. **Mains Specific Guidelines**:
   - Questions should have clear dimensions to address
   - Should allow for diagram/flowchart usage
   - Must have scope for examples and case studies
   - Conclusion should require way forward/suggestions
`}

**Output Format** (JSON only, no markdown):

${questionType === 'prelims_mcq' ? `
\`\`\`json
{
  "questions": [
    {
      "question_text": "Full question text",
      "options": {
        "A": "Option A text",
        "B": "Option B text", 
        "C": "Option C text",
        "D": "Option D text"
      },
      "correct_answer": "A",
      "explanation": "Why this is correct and why others are wrong",
      "difficulty_level": "easy/medium/hard",
      "year_relevance": "Which recent year's pattern does this follow",
      "syllabus_linkage": "Specific GS paper and topic",
      "current_affairs_link": "If linked to recent event, mention it"
    }
  ]
}
\`\`\`
` : `
\`\`\`json
{
  "questions": [
    {
      "question_text": "Full question text with command word",
      "word_limit": ${specs.wordLimit},
      "marks": ${specs.marks},
      "suggested_approach": {
        "introduction": "What to cover in introduction",
        "body_dimensions": [
          "Dimension 1 to analyze",
          "Dimension 2 to analyze", 
          "Dimension 3 to analyze"
        ],
        "examples_needed": "Type of examples that would strengthen answer",
        "conclusion_focus": "What conclusion should emphasize"
      },
      "key_concepts": ["Concept 1", "Concept 2", "Concept 3"],
      "current_affairs_integration": "How to integrate current affairs if applicable",
      "diagram_opportunity": "What diagram/flowchart can be used",
      "difficulty_level": "easy/medium/hard",
      "year_relevance": "Which recent year's pattern does this follow"
    }
  ]
}
\`\`\`
`}

**Generate exactly ${count} questions following above guidelines.**`;

    console.log('Generating questions with AI...');

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { 
            role: 'system', 
            content: 'You are an expert UPSC question paper setter. Always respond with valid JSON only.' 
          },
          { role: 'user', content: generationPrompt }
        ],
        response_format: { type: "json_object" }
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), 
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI service credits exhausted. Please contact support.' }), 
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiResult = await aiResponse.json();
    let generatedQuestions;
    try {
      const content = aiResult.choices[0].message.content;
      generatedQuestions = typeof content === 'string' ? JSON.parse(content) : content;
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      throw new Error('Invalid question format from AI');
    }

    // Store generated questions in database
    const questionsToInsert = generatedQuestions.questions.map((q: any) => ({
      question_text: q.question_text,
      question_type: questionType,
      subject: subject,
      topic: topic,
      word_limit: specs.wordLimit,
      marks: specs.marks,
      difficulty_level: q.difficulty_level || difficulty,
      exam_type: 'UPSC',
      is_pyq: false,
      tags: [
        ...(q.key_concepts || []),
        ...(q.syllabus_linkage ? [q.syllabus_linkage] : [])
      ]
    }));

    const { data: insertedQuestions, error: insertError } = await supabase
      .from('upsc_question_bank')
      .insert(questionsToInsert)
      .select();

    if (insertError) {
      console.error('Error saving questions:', insertError);
      throw insertError;
    }

    console.log(`Generated and saved ${insertedQuestions.length} questions`);

    return new Response(
      JSON.stringify({ 
        success: true,
        questions: generatedQuestions.questions,
        savedQuestions: insertedQuestions,
        count: insertedQuestions.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-upsc-questions:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        success: false 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});