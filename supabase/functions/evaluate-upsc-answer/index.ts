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
      questionText, 
      studentAnswer, 
      wordLimit, 
      subject,
      questionId 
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

    // Count words in student answer
    const wordCount = studentAnswer.trim().split(/\s+/).length;
    
    // Extract and verify facts from student answer
    const extractedFacts = {
      articles: studentAnswer.match(/Article\s+(\d+[A-Z]?)/gi) || [],
      years: studentAnswer.match(/\b(1[0-9]{3}|20[0-2][0-9])\b/g) || [],
      cases: studentAnswer.match(/v[s]?\.\s+[A-Z][a-z]+/g) || []
    };
    
    let factVerificationResults = {
      verified: 0,
      unverified: 0,
      factualErrors: [] as string[]
    };
    
    // Verify constitutional facts
    if (extractedFacts.articles.length > 0 && subject.toLowerCase().includes('polity')) {
      const articles = extractedFacts.articles.map((a: string) => a.replace(/Article\s+/i, ''));
      const { data: constitutionalFacts } = await supabase
        .from('constitutional_facts')
        .select('reference_number, title')
        .in('reference_number', articles)
        .eq('verification_status', 'verified');
      
      const verifiedArticles = constitutionalFacts?.map(f => f.reference_number) || [];
      const unverifiedArticles = articles.filter((a: string) => !verifiedArticles.includes(a));
      
      factVerificationResults.verified += verifiedArticles.length;
      factVerificationResults.unverified += unverifiedArticles.length;
      
      if (unverifiedArticles.length > 0) {
        factVerificationResults.factualErrors.push(
          `Unverified Article references: ${unverifiedArticles.join(', ')}. Please cross-check these.`
        );
      }
    }
    
    // Verify historical facts
    if (extractedFacts.years.length > 0 && subject.toLowerCase().includes('history')) {
      const years = extractedFacts.years.map((y: string) => parseInt(y));
      const { data: historicalFacts } = await supabase
        .from('historical_facts')
        .select('event_year, event_name')
        .in('event_year', years)
        .eq('verification_status', 'verified');
      
      factVerificationResults.verified += historicalFacts?.length || 0;
    }
    
    const factCheckingNote = factVerificationResults.verified > 0 
      ? `\n\n**FACT VERIFICATION RESULTS:**
- ✅ Verified Facts: ${factVerificationResults.verified}
- ⚠️ Unverified Facts: ${factVerificationResults.unverified}
${factVerificationResults.factualErrors.length > 0 ? `- ❌ Potential Issues: ${factVerificationResults.factualErrors.join('; ')}` : ''}

**INSTRUCTION**: If unverified facts are present, deduct 2 marks per unverified critical fact. Mention this in the improvements section.`
      : '';

    // Create comprehensive evaluation prompt
    const evaluationPrompt = `You are an expert UPSC Mains examiner with 20+ years of experience evaluating civil services answers. Your task is to evaluate the following answer with utmost precision and provide actionable feedback.

**Question**: ${questionText}
**Word Limit**: ${wordLimit} words
**Actual Word Count**: ${wordCount} words
**Subject**: ${subject}

**Student's Answer**:
${studentAnswer}

**Evaluation Criteria (Based on UPSC Marking Scheme):**

1. **INTRODUCTION (15% of marks)**:
   - Contextual relevance
   - Clear definition of key terms
   - Sets proper scope for the answer

2. **BODY/CONTENT (70% of marks)**:
   - **Factual Accuracy**: Correctness of facts, data, statistics
   - **Coverage & Depth**: Comprehensive coverage of all dimensions
   - **Multi-dimensional Analysis**: 
     - Social perspective
     - Economic perspective
     - Political perspective
     - Ethical/moral perspective (if relevant)
     - Environmental perspective (if relevant)
   - **Examples & Case Studies**: Relevant and current examples
   - **Current Affairs Integration**: Links to recent events, policies, judgments
   - **Diagram/Flowchart**: Effective use of visual aids (if applicable)
   - **Logical Flow**: Smooth transition between points
   - **Critical Analysis**: Not just description, but analysis

3. **CONCLUSION (15% of marks)**:
   - Balanced summary
   - Way forward with specific suggestions
   - Forward-looking perspective

4. **PRESENTATION**:
   - Structure and organization
   - Language clarity
   - Adherence to word limit
   - Proper paragraphing

${factCheckingNote}

**Your Task**: Provide a comprehensive evaluation in JSON format with the following structure:

\`\`\`json
{
  "overall_score": <number out of 100>,
  "breakdown": {
    "structure_score": <number out of 100>,
    "content_score": <number out of 100>,
    "analysis_score": <number out of 100>,
    "presentation_score": <number out of 100>
  },
  "strengths": [
    "Specific strength 1 with example from answer",
    "Specific strength 2 with example from answer",
    "Specific strength 3 with example from answer"
  ],
  "improvements": [
    "Specific improvement 1 with concrete suggestion",
    "Specific improvement 2 with concrete suggestion",
    "Specific improvement 3 with concrete suggestion",
    "Specific improvement 4 with concrete suggestion",
    "Specific improvement 5 with concrete suggestion"
  ],
  "missing_points": [
    "Critical point 1 that was missed",
    "Critical point 2 that was missed",
    "Critical point 3 that was missed"
  ],
  "current_affairs_missed": [
    "Recent event/policy/judgment 1 that could have been mentioned",
    "Recent event/policy/judgment 2 that could have been mentioned"
  ],
  "model_answer_structure": "A well-structured model answer (250-300 words) demonstrating ideal approach. Include:\n- Clear introduction with definitions\n- Body with multiple dimensions\n- Specific examples and data\n- Current affairs integration\n- Proper conclusion with way forward",
  "word_limit_feedback": "Comment on whether word count is appropriate, too less, or exceeds limit"
}
\`\`\`

**Critical Instructions**:
- Be specific in feedback, cite exact portions of the answer
- Provide actionable suggestions, not generic advice
- Model answer should demonstrate best practices
- Consider current year (2024-25) for current affairs relevance
- Be encouraging but honest about gaps
- Each improvement should be unique and non-repetitive`;

    console.log('Sending evaluation request to AI...');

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
            content: 'You are an expert UPSC examiner. Always respond with valid JSON only, no markdown formatting or extra text.' 
          },
          { role: 'user', content: evaluationPrompt }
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
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiResult = await aiResponse.json();
    console.log('AI response received');

    let evaluation;
    try {
      const content = aiResult.choices[0].message.content;
      evaluation = typeof content === 'string' ? JSON.parse(content) : content;
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      throw new Error('Invalid evaluation format from AI');
    }

    // Store evaluation in database
    const { data: savedEvaluation, error: saveError } = await supabase
      .from('upsc_answer_practice')
      .insert({
        student_id: user.id,
        question_id: questionId || null,
        question_text: questionText,
        student_answer: studentAnswer,
        word_count: wordCount,
        overall_score: evaluation.overall_score,
        structure_score: evaluation.breakdown.structure_score,
        content_score: evaluation.breakdown.content_score,
        analysis_score: evaluation.breakdown.analysis_score,
        presentation_score: evaluation.breakdown.presentation_score,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        missing_points: evaluation.missing_points,
        current_affairs_missed: evaluation.current_affairs_missed,
        model_answer: evaluation.model_answer_structure,
        evaluator_feedback: evaluation.word_limit_feedback
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving evaluation:', saveError);
      throw saveError;
    }

    console.log('Evaluation saved successfully');

    return new Response(
      JSON.stringify({ 
        success: true,
        evaluation: {
          ...evaluation,
          id: savedEvaluation.id,
          wordCount,
          savedAt: savedEvaluation.created_at
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in evaluate-upsc-answer:', error);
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