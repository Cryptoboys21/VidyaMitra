import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { updateDNAFromEvent } from '../_shared/learningDNA.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Levenshtein distance algorithm for string similarity
function levenshteinDistance(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  const matrix: number[][] = [];
  
  for (let i = 0; i <= s2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= s1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  
  return matrix[s2.length][s1.length];
}

// Calculate similarity percentage (0-100)
function calculateSimilarity(str1: string, str2: string): number {
  const distance = levenshteinDistance(str1, str2);
  const maxLength = Math.max(str1.length, str2.length);
  if (maxLength === 0) return 100;
  return ((maxLength - distance) / maxLength) * 100;
}

// Normalize answer for comparison (remove extra spaces, punctuation, case)
function normalizeAnswer(answer: string): string {
  return answer
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove punctuation
    .replace(/\s+/g, ' ')     // Normalize spaces
    .trim();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { questionId, studentAnswer, questionText, subject, topic, academicLevel } = await req.json();
    
    // Input validation
    if (!studentAnswer || studentAnswer.trim().length === 0) {
      return new Response(JSON.stringify({ error: 'Answer cannot be empty' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (studentAnswer.length > 2000) {
      return new Response(JSON.stringify({ error: 'Answer too long (max 2000 characters)' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!LOVABLE_API_KEY || !supabaseUrl || !supabaseKey) {
      throw new Error('Missing environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify authorization
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('Starting multi-stage verification for user:', user.id);

    // STAGE 1: Pattern Match - Check ground truth database
    const { data: groundTruth } = await supabase
      .from('verified_answers')
      .select('*')
      .eq('question_id', questionId)
      .maybeSingle();

    let verificationMethod = 'ai_only';
    let isCorrect = false;
    let confidence = 0;
    let feedback = '';
    let strengths: string[] = [];
    let improvements: string[] = [];
    let levDistance = null;

    // STAGE 2: If ground truth exists, use pattern matching
    if (groundTruth) {
      console.log('Ground truth found, performing pattern match');
      
      const normalizedStudentAnswer = normalizeAnswer(studentAnswer);
      const normalizedCorrectAnswer = normalizeAnswer(groundTruth.correct_answer);
      
      // Calculate similarity
      const similarity = calculateSimilarity(normalizedStudentAnswer, normalizedCorrectAnswer);
      levDistance = levenshteinDistance(normalizedStudentAnswer, normalizedCorrectAnswer);
      
      console.log('Similarity score:', similarity, 'Distance:', levDistance);
      
      // Check exact match first
      if (similarity >= 95) {
        verificationMethod = 'pattern_match_exact';
        isCorrect = true;
        confidence = 0.99;
        feedback = groundTruth.explanation || 'Correct! Your answer matches the expected solution.';
        strengths = ['Accurate answer', 'Good understanding of the concept'];
      }
      // Check acceptable variations
      else if (groundTruth.acceptable_variations && Array.isArray(groundTruth.acceptable_variations)) {
        const matchesVariation = groundTruth.acceptable_variations.some((variation: string) => {
          const varSimilarity = calculateSimilarity(normalizedStudentAnswer, normalizeAnswer(variation));
          return varSimilarity >= 90;
        });
        
        if (matchesVariation) {
          verificationMethod = 'pattern_match_variation';
          isCorrect = true;
          confidence = 0.95;
          feedback = 'Correct! Your answer is an acceptable variation of the solution.';
          strengths = ['Valid alternative approach', 'Good conceptual understanding'];
        }
      }
      // Check for partial credit
      else if (similarity >= 60 && similarity < 95) {
        verificationMethod = 'pattern_match_partial';
        isCorrect = false;
        confidence = 0.70;
        feedback = 'Partially correct. You have the right idea but some details need refinement.';
        improvements = ['Review the specific details', 'Check your approach carefully'];
        
        // Use AI to provide more detailed feedback for partial matches
        if (LOVABLE_API_KEY) {
          console.log('Requesting AI feedback for partial match');
          verificationMethod = 'hybrid_partial';
        }
      }
      // Low similarity - likely incorrect but use AI to confirm and provide feedback
      else {
        verificationMethod = 'hybrid_low_similarity';
        isCorrect = false;
        confidence = 0.50;
      }
    }

    // STAGE 3: AI Verification (when no ground truth or hybrid needed)
    if (!groundTruth || verificationMethod.startsWith('hybrid_')) {
      console.log('Using AI verification, method:', verificationMethod);
      
      // Get student's past performance for context
      const { data: studentProfile } = await supabase
        .from('profiles')
        .select('grade')
        .eq('id', user.id)
        .maybeSingle();

      const studentGrade = studentProfile?.grade || academicLevel || 'high school';

      const systemPrompt = `You are an expert ${subject} tutor verifying a student's answer for a ${studentGrade} student.

Your task:
1. Analyze if the student's answer demonstrates understanding of the concept
2. Check for correct methodology and reasoning (not just final answer)
3. Provide constructive feedback WITHOUT revealing the complete solution
4. If answer is partially correct, acknowledge what's right and guide toward improvement
5. Be encouraging but honest and adjust tone for ${studentGrade} level

Grading criteria:
- Correct: Student shows proper understanding and correct approach (80%+ accuracy)
- Partially Correct: Right concept but minor errors or incomplete (50-79% accuracy)
- Incorrect: Fundamental misunderstanding or wrong approach (<50% accuracy)

Never reveal the complete solution - only guide!`;

      const userPrompt = `Question: ${questionText}
Topic: ${topic}

Student's Answer: ${studentAnswer}

${groundTruth ? `Reference Answer: ${groundTruth.correct_answer}\n` : ''}

Verify this answer and provide detailed feedback. Rate your confidence (0-1) in the verification.`;

      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          tools: [
            {
              type: 'function',
              function: {
                name: 'verify_answer',
                description: 'Verify student answer and provide feedback with error analysis',
                parameters: {
                  type: 'object',
                  properties: {
                    is_correct: {
                      type: 'boolean',
                      description: 'True if answer is correct or mostly correct (80%+)'
                    },
                    confidence: {
                      type: 'number',
                      description: 'Confidence in verification from 0 to 1 (e.g., 0.85 = 85% confident)',
                      minimum: 0,
                      maximum: 1
                    },
                    feedback: {
                      type: 'string',
                      description: 'Constructive feedback without revealing full solution (max 200 words)'
                    },
                    strengths: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'What the student did well (2-3 items)'
                    },
                    improvements: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Areas to improve without giving away answer (2-3 items)'
                    },
                    error_type: {
                      type: 'string',
                      enum: ['none', 'calculation', 'conceptual', 'procedural', 'misread', 'prerequisite', 'notation', 'vocabulary', 'incomplete'],
                      description: 'Type of error if answer is incorrect. Use "none" if correct.'
                    },
                    error_severity: {
                      type: 'string',
                      enum: ['low', 'medium', 'high'],
                      description: 'Severity of the error. Low=minor mistake, High=fundamental misunderstanding'
                    }
                  },
                  required: ['is_correct', 'confidence', 'feedback', 'error_type', 'error_severity']
                }
              }
            }
          ],
          tool_choice: { type: 'function', function: { name: 'verify_answer' } }
        }),
      });

      if (!response.ok) {
        if (response.status === 429 || response.status === 402) {
          return new Response(JSON.stringify({ error: 'Service temporarily unavailable' }), {
            status: response.status,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        throw new Error('AI verification failed');
      }

      const aiData = await response.json();
      const toolCall = aiData.choices[0]?.message?.tool_calls?.[0];
      
      if (!toolCall) {
        throw new Error('No verification result from AI');
      }

      const aiVerification = JSON.parse(toolCall.function.arguments);

      // Override with AI results if this was AI-only or merge with pattern match
      if (!groundTruth || verificationMethod.startsWith('hybrid_')) {
        isCorrect = aiVerification.is_correct;
        confidence = aiVerification.confidence;
        feedback = aiVerification.feedback;
        strengths = aiVerification.strengths || [];
        improvements = aiVerification.improvements || [];
        
        // Apply confidence calibration if available
        const { data: calibrationData } = await supabase
          .from('ai_confidence_calibration')
          .select('actual_accuracy, sample_size')
          .eq('subject', subject)
          .gte('reported_confidence_range', `[${Math.floor(confidence * 10) / 10}`)
          .lt('reported_confidence_range', `[${Math.ceil((confidence + 0.1) * 10) / 10}`)
          .order('sample_size', { ascending: false })
          .limit(1);

        if (calibrationData && calibrationData.length > 0 && calibrationData[0].sample_size >= 5) {
          const calibratedConfidence = calibrationData[0].actual_accuracy / 100;
          console.log(`Calibrating confidence from ${confidence.toFixed(2)} to ${calibratedConfidence.toFixed(2)} based on ${calibrationData[0].sample_size} samples`);
          confidence = calibratedConfidence;
        }
        
        if (!groundTruth) {
          verificationMethod = 'ai_only';
        }
      }
    }

    // STAGE 4: Confidence Check - Flag for human review if confidence < 70%
    const needsReview = confidence < 0.70;
    
    if (needsReview) {
      console.log('Low confidence, flagging for human review');
    }

    // Store verification in database
    const { data: verificationRecord, error: insertError } = await supabase
      .from('answer_verifications')
      .insert({
        question_id: questionId,
        student_id: user.id,
        student_answer: studentAnswer.trim(),
        is_correct: isCorrect,
        tutor_feedback: feedback,
        verification_method: verificationMethod
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error storing verification:', insertError);
    }

    // Store accuracy tracking
    if (verificationRecord && groundTruth) {
      await supabase
        .from('verification_accuracy')
        .insert({
          verification_id: verificationRecord.id,
          student_id: user.id,
          subject: subject,
          ai_decision: isCorrect,
          ai_confidence: confidence,
          expert_decision: null, // To be filled by expert review
          was_ai_correct: null,  // To be determined after expert review
          verification_method: verificationMethod,
          levenshtein_distance: levDistance
        });
    }

    // Add to review queue if needed
    if (needsReview && verificationRecord) {
      await supabase
        .from('verification_review_queue')
        .insert({
          verification_id: verificationRecord.id,
          student_id: user.id,
          subject: subject,
          question_text: questionText,
          student_answer: studentAnswer.trim(),
          ai_verdict: isCorrect,
          ai_confidence: confidence,
          ai_feedback: feedback,
          priority: confidence < 0.50 ? 'high' : 'medium',
          status: 'pending'
        });
    }

    // ============= DNA UPDATE: Track answer verification =============
    // Get error type from AI verification if available
    const errorType = !isCorrect ? (verificationMethod === 'ai_only' || verificationMethod.startsWith('hybrid_') 
      ? 'conceptual' // Default if AI didn't provide specific type
      : 'none') : 'none';
    const errorSeverity = !isCorrect ? 'medium' : 'low';

    try {
      const dnaEventType = isCorrect ? 'question_answered' : 'concept_struggle';
      
      await updateDNAFromEvent(supabase, user.id, {
        event_type: dnaEventType,
        event_source: 'verify_answer',
        subject: subject,
        topic: topic,
        event_data: {
          is_correct: isCorrect,
          confidence: confidence,
          verification_method: verificationMethod,
          needs_review: needsReview,
          has_ground_truth: !!groundTruth,
          // Track error patterns
          low_confidence: confidence < 0.70,
          high_confidence_correct: isCorrect && confidence >= 0.85,
          // Track if partial credit
          partial_match: verificationMethod.includes('partial'),
          // Track if student got close but not quite
          close_but_wrong: !isCorrect && levDistance !== null && levDistance < 10,
          error_type: errorType
        }
      });
      console.log(`DNA updated for answer verification: ${dnaEventType}`);
    } catch (dnaError) {
      console.error('Error updating DNA (non-critical):', dnaError);
    }

    // ============= PHASE 2: Error Pattern DNA Tracking =============
    if (!isCorrect && errorType !== 'none') {
      try {
        console.log(`[verify-answer] Tracking error_pattern DNA event: ${errorType}`);
        await updateDNAFromEvent(supabase, user.id, {
          event_type: 'error_pattern',
          event_source: 'verify_answer',
          subject: subject,
          topic: topic,
          event_data: {
            error_type: errorType,
            severity: errorSeverity,
            is_recurring: false,
            verification_method: verificationMethod,
            confidence: confidence
          }
        });
        console.log('[verify-answer] Error pattern DNA tracked');
      } catch (epError) {
        console.error('[verify-answer] Error pattern tracking failed (non-critical):', epError);
      }
    }

    // Calculate historical AI accuracy for transparency
    const { data: accuracyStats } = await supabase
      .from('verification_accuracy')
      .select('was_ai_correct')
      .eq('subject', subject)
      .not('was_ai_correct', 'is', null)
      .limit(100);

    let aiAccuracy = null;
    if (accuracyStats && accuracyStats.length >= 10) {
      const correct = accuracyStats.filter(s => s.was_ai_correct).length;
      aiAccuracy = (correct / accuracyStats.length) * 100;
    }

    const confidenceLevel = confidence >= 0.85 ? 'high' : confidence >= 0.70 ? 'medium' : 'low';

    return new Response(JSON.stringify({
      is_correct: isCorrect,
      confidence: confidence,
      confidence_level: confidenceLevel,
      feedback: feedback,
      strengths: strengths,
      improvements: improvements,
      verification_method: verificationMethod,
      needs_review: needsReview,
      transparency: {
        method: verificationMethod,
        confidence_score: `${(confidence * 100).toFixed(0)}%`,
        has_ground_truth: !!groundTruth,
        similarity_score: levDistance !== null ? `${calculateSimilarity(studentAnswer, groundTruth?.correct_answer || '').toFixed(0)}%` : null,
        ai_accuracy: aiAccuracy && accuracyStats ? `${aiAccuracy.toFixed(0)}% accurate (based on ${accuracyStats.length} reviews)` : 'Building accuracy baseline'
      },
      message: isCorrect 
        ? '🎉 Great work! Your answer shows good understanding.'
        : needsReview 
          ? '🤔 Your answer has been flagged for expert review. You\'ll get detailed feedback soon.'
          : '💡 Not quite there yet, but you\'re learning! Check the feedback.'
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in verify-answer:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Verification failed' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});