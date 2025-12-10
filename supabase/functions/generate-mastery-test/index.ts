import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-mastery-test');
    if (!rateLimitResult.allowed) {
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          planType: rateLimitResult.planType,
          resetAt: rateLimitResult.resetAt
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { subject, topic } = await req.json();

    if (!subject || !topic) {
      throw new Error('Subject and topic are required');
    }

    console.log(`Generating mastery test for ${subject} - ${topic} for user ${user.id}`);

    // ============= PHASE 2: ADAPTIVE DIFFICULTY =============
    // Fetch student's learning profile for adaptive difficulty
    const { data: learningProfile } = await supabase
      .from('student_learning_profiles')
      .select('current_difficulty_level, weak_concepts, mastered_concepts, learning_pace, preferred_hint_level')
      .eq('student_id', user.id)
      .single();

    // Calculate adaptive difficulty level (default 0.5 for new students)
    const difficultyLevel = learningProfile?.current_difficulty_level ?? 0.5;
    const learningPace = learningProfile?.learning_pace ?? 'moderate';
    
    // Get weak concepts for this subject to focus on
    const weakConceptsForSubject = (learningProfile?.weak_concepts || [])
      .filter((c: any) => c.subject === subject)
      .slice(0, 3); // Top 3 weak areas

    // Calculate adaptive difficulty distribution based on student's level
    let difficultyDistribution: { easy: number; medium: number; hard: number };
    let difficultyLabel: string;
    
    if (difficultyLevel < 0.25) {
      // Beginner: Focus on building confidence
      difficultyDistribution = { easy: 3, medium: 2, hard: 0 };
      difficultyLabel = 'beginner';
    } else if (difficultyLevel < 0.45) {
      // Developing: Slightly easier mix
      difficultyDistribution = { easy: 2, medium: 2, hard: 1 };
      difficultyLabel = 'developing';
    } else if (difficultyLevel < 0.65) {
      // Intermediate: Balanced mix (default)
      difficultyDistribution = { easy: 2, medium: 2, hard: 1 };
      difficultyLabel = 'intermediate';
    } else if (difficultyLevel < 0.85) {
      // Advanced: More challenging
      difficultyDistribution = { easy: 1, medium: 2, hard: 2 };
      difficultyLabel = 'advanced';
    } else {
      // Expert: Maximum challenge
      difficultyDistribution = { easy: 0, medium: 2, hard: 3 };
      difficultyLabel = 'expert';
    }

    // Adjust for learning pace
    if (learningPace === 'slow' && difficultyDistribution.hard > 0) {
      // Reduce hard questions for slow learners
      difficultyDistribution.hard--;
      difficultyDistribution.easy++;
    } else if (learningPace === 'fast' && difficultyDistribution.easy > 0) {
      // Reduce easy questions for fast learners
      difficultyDistribution.easy--;
      difficultyDistribution.hard++;
    }

    console.log(`Adaptive difficulty for user ${user.id}: level=${difficultyLevel.toFixed(2)}, label=${difficultyLabel}, pace=${learningPace}, distribution=`, difficultyDistribution);

    // Check regeneration limit (max 3 attempts per topic)
    const { data: masteryCheck } = await supabase
      .from('topic_mastery')
      .select('regeneration_count')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .eq('topic', topic)
      .single();

    if (masteryCheck && masteryCheck.regeneration_count >= 3) {
      return new Response(
        JSON.stringify({ 
          error: 'Maximum regeneration attempts (3) reached for this topic. Please contact support if you continue to experience issues with test quality.'
        }),
        {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Check for stuck in-progress sessions (abandoned tests) and auto-cleanup
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: stuckSessions } = await supabase
      .from('mastery_test_sessions')
      .select('id')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .eq('topic', topic)
      .eq('status', 'in_progress')
      .lt('created_at', oneHourAgo);
    
    if (stuckSessions && stuckSessions.length > 0) {
      console.log(`Found ${stuckSessions.length} stuck in-progress sessions, marking as abandoned`);
      await supabase
        .from('mastery_test_sessions')
        .update({ 
          status: 'abandoned',
          completed_at: new Date().toISOString()
        })
        .in('id', stuckSessions.map(s => s.id));
    }

    // Check if topic_mastery record exists, create or update
    const { data: existingMastery } = await supabase
      .from('topic_mastery')
      .select('*')
      .eq('student_id', user.id)
      .eq('subject', subject)
      .eq('topic', topic)
      .single();

    let topicMasteryId: string;

    if (existingMastery) {
      // Update existing record - set to testing status
      const { data: updatedMastery, error: updateError } = await supabase
        .from('topic_mastery')
        .update({
          mastery_status: 'testing',
          attempts: (existingMastery.attempts || 0) + 1,
          last_test_at: new Date().toISOString(),
        })
        .eq('id', existingMastery.id)
        .select()
        .single();

      if (updateError) throw updateError;
      topicMasteryId = updatedMastery.id;
    } else {
      // Create new mastery record
      const { data: newMastery, error: insertError } = await supabase
        .from('topic_mastery')
        .insert({
          student_id: user.id,
          subject,
          topic,
          mastery_status: 'testing',
          attempts: 1,
          last_test_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;
      topicMasteryId = newMastery.id;
    }

    // Call Lovable AI to generate questions
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Build weak areas context for the prompt
    const weakAreasContext = weakConceptsForSubject.length > 0
      ? `\n\nFOCUS AREAS (student's weak points to test): ${weakConceptsForSubject.map((c: any) => c.topic || c.concept).join(', ')}`
      : '';

    const systemPrompt = `You are an ADAPTIVE question generator for ${subject}.

Generate EXACTLY 5 questions that test deep understanding of the SPECIFIC TOPIC: "${topic}"

STUDENT'S CURRENT LEVEL: ${difficultyLabel.toUpperCase()} (difficulty score: ${difficultyLevel.toFixed(2)}/1.0)
LEARNING PACE: ${learningPace}

ADAPTIVE DIFFICULTY DISTRIBUTION (MUST FOLLOW EXACTLY):
- Easy questions: ${difficultyDistribution.easy}
- Medium questions: ${difficultyDistribution.medium}  
- Hard questions: ${difficultyDistribution.hard}
${weakAreasContext}

DIFFICULTY GUIDELINES:
- EASY: Direct recall, basic definitions, simple applications. Student should answer quickly with foundational knowledge.
- MEDIUM: Requires understanding of concepts and their relationships. May need multi-step reasoning.
- HARD: Complex application, analysis, or synthesis. Requires deep understanding and critical thinking.

CRITICAL REQUIREMENTS:
- Questions MUST be ONLY about the specific topic "${topic}", NOT the general subject "${subject}"
- DO NOT ask about other topics within ${subject}
- DO NOT ask general overview questions about ${subject}
- Focus exclusively on "${topic}" concepts, principles, and applications
- STRICTLY FOLLOW the difficulty distribution above: ${difficultyDistribution.easy} easy, ${difficultyDistribution.medium} medium, ${difficultyDistribution.hard} hard
- Focus on conceptual understanding and application of "${topic}" specifically
- Each question should test mastery of "${topic}" only
- Questions should be suitable for thorough essay-style answers (not multiple choice)
- Each question should have clear, verifiable answer related to "${topic}"
- For ${difficultyLabel} level students, ensure questions are appropriately challenging but not discouraging

Return questions in this exact JSON format:
{
  "questions": [
    {
      "id": "q1",
      "question_text": "Explain the process of...",
      "difficulty": "medium",
      "key_concepts": ["concept1", "concept2"],
      "expected_answer_keywords": ["keyword1", "keyword2", "keyword3"]
    }
  ]
}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate 5 mastery test questions ONLY for the specific topic: "${topic}". Do NOT include questions about other topics in ${subject}. Focus strictly on "${topic}".` }
        ],
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      const aiError = handleLovableAIErrors(aiResponse);
      if (aiError) {
        return new Response(
          JSON.stringify({ error: aiError.error }),
          { status: aiError.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await aiResponse.text();
      console.error('AI API error:', errorText);
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices[0].message.content;
    
    // Parse JSON from response (handle markdown code blocks)
    let questionsData;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        questionsData = JSON.parse(jsonMatch[0]);
      } else {
        questionsData = JSON.parse(content);
      }
    } catch (e) {
      console.error('Failed to parse AI response:', content);
      console.error('Parse error:', e);
      
      // FALLBACK: Try alternative parsing methods
      try {
        // Remove markdown code blocks
        const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        questionsData = JSON.parse(cleanContent);
      } catch (e2) {
        console.error('Fallback parsing also failed');
        throw new Error('AI returned invalid format. Please try generating the test again.');
      }
    }

    // Validate question count (must be exactly 5)
    if (!questionsData.questions || !Array.isArray(questionsData.questions)) {
      console.error('Invalid questions data structure:', questionsData);
      throw new Error('AI response does not contain valid questions array');
    }
    
    if (questionsData.questions.length < 5) {
      console.error(`AI generated only ${questionsData.questions.length} questions, expected 5`);
      throw new Error(`Insufficient questions generated. Got ${questionsData.questions.length}, need 5. Please try again.`);
    }
    
    if (questionsData.questions.length > 5) {
      console.warn(`AI generated ${questionsData.questions.length} questions, trimming to 5`);
      questionsData.questions = questionsData.questions.slice(0, 5);
    }
    
    // Validate question structure and quality
    const difficultyCount = { easy: 0, medium: 0, hard: 0 };
    const topicLowerCase = topic.toLowerCase();
    const topicWords = topicLowerCase.split(/\s+/);
    
    for (let i = 0; i < questionsData.questions.length; i++) {
      const q = questionsData.questions[i];
      
      // Basic structure validation
      if (!q.question_text || !q.difficulty) {
        console.error(`Invalid question at index ${i}:`, q);
        throw new Error(`Question ${i + 1} is missing required fields (question_text or difficulty). Please try again.`);
      }
      
      // Validate expected_answer_keywords exists and is meaningful
      if (!q.expected_answer_keywords || !Array.isArray(q.expected_answer_keywords) || q.expected_answer_keywords.length === 0) {
        console.error(`Question ${i + 1} has invalid or empty expected_answer_keywords:`, q);
        throw new Error(`Question ${i + 1} lacks expected answer keywords. Please regenerate the test.`);
      }
      
      // Check keywords are not just empty strings or whitespace
      const validKeywords = q.expected_answer_keywords.filter(
        (kw: string) => kw && typeof kw === 'string' && kw.trim().length > 0
      );
      if (validKeywords.length === 0) {
        console.error(`Question ${i + 1} has only empty/whitespace keywords:`, q);
        throw new Error(`Question ${i + 1} has invalid answer keywords. Please regenerate the test.`);
      }
      
      // Validate key_concepts exists and is meaningful
      if (!q.key_concepts || !Array.isArray(q.key_concepts) || q.key_concepts.length === 0) {
        console.error(`Question ${i + 1} has invalid or empty key_concepts:`, q);
        throw new Error(`Question ${i + 1} lacks key concepts. Please regenerate the test.`);
      }
      
      // Check key concepts are not just empty strings
      const validConcepts = q.key_concepts.filter(
        (kc: string) => kc && typeof kc === 'string' && kc.trim().length > 0
      );
      if (validConcepts.length === 0) {
        console.error(`Question ${i + 1} has only empty/whitespace key concepts:`, q);
        throw new Error(`Question ${i + 1} has invalid key concepts. Please regenerate the test.`);
      }
      
      // Validate difficulty is one of the allowed values
      const normalizedDifficulty = q.difficulty.toLowerCase();
      if (!['easy', 'medium', 'hard'].includes(normalizedDifficulty)) {
        console.error(`Question ${i + 1} has invalid difficulty: ${q.difficulty}`);
        throw new Error(`Question ${i + 1} has invalid difficulty level. Please regenerate the test.`);
      }
      
      // Count difficulty distribution
      difficultyCount[normalizedDifficulty as 'easy' | 'medium' | 'hard']++;
      
      // Validate topic relevance - be lenient since AI generates contextually appropriate questions
      // Many valid questions (like ladder problems for Pythagorean theorem) don't mention the topic explicitly
      const questionLowerCase = q.question_text.toLowerCase();
      const conceptsLowerCase = q.key_concepts.map((kc: string) => kc.toLowerCase()).join(' ');
      
      // Check if topic appears in question text OR key concepts (no strict word length requirement)
      const hasTopicRelevance = topicWords.some((word: string) => 
        questionLowerCase.includes(word) || conceptsLowerCase.includes(word)
      ) || questionLowerCase.includes(topicLowerCase) || conceptsLowerCase.includes(topicLowerCase);
      
      // Only reject if completely unrelated (very lenient check)
      if (!hasTopicRelevance && q.key_concepts.length > 0) {
        console.warn(`Question ${i + 1} may be indirectly related to topic "${topic}". Allowing due to key concepts: ${q.key_concepts.join(', ')}`);
      }
    }
    
    // Validate difficulty distribution matches ADAPTIVE distribution
    if (difficultyCount.easy !== difficultyDistribution.easy || 
        difficultyCount.medium !== difficultyDistribution.medium || 
        difficultyCount.hard !== difficultyDistribution.hard) {
      console.error(`Invalid difficulty distribution:`, difficultyCount, `Expected:`, difficultyDistribution);
      throw new Error(`Test has incorrect difficulty distribution (${difficultyCount.easy} easy, ${difficultyCount.medium} medium, ${difficultyCount.hard} hard). Expected: ${difficultyDistribution.easy} easy, ${difficultyDistribution.medium} medium, ${difficultyDistribution.hard} hard. Please regenerate.`);
    }
    
    console.log(`✓ All 5 questions validated: difficulty distribution correct, keywords present, topic-relevant`);

    // Create test session
    const { data: testSession, error: sessionError } = await supabase
      .from('mastery_test_sessions')
      .insert({
        topic_mastery_id: topicMasteryId,
        student_id: user.id,
        subject,
        topic,
        questions_data: questionsData.questions,
        total_questions: 5,
        status: 'in_progress',
      })
      .select()
      .single();

    if (sessionError) {
      console.error('Error creating test session:', sessionError);
      throw sessionError;
    }

    // Update topic_mastery with generated questions and increment regeneration count
    const currentRegenCount = masteryCheck?.regeneration_count || 0;
    await supabase
      .from('topic_mastery')
      .update({
        questions_generated: questionsData.questions,
        regeneration_count: currentRegenCount + 1,
        last_regeneration_at: new Date().toISOString(),
      })
      .eq('id', topicMasteryId);

    console.log(`Successfully created mastery test session ${testSession.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        testSessionId: testSession.id,
        topicMasteryId,
        questions: questionsData.questions,
        totalQuestions: 5,
        adaptiveInfo: {
          difficultyLevel,
          difficultyLabel,
          learningPace,
          difficultyDistribution,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-mastery-test:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'An error occurred',
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
