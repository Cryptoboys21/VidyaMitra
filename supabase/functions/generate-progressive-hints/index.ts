import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { updateDNAFromEvent } from '../_shared/learningDNA.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { questionId, studentAnswer } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-progressive-hints');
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

    // Fetch question details
    const { data: question, error: questionError } = await supabase
      .from('questions')
      .select('*')
      .eq('id', questionId)
      .single();

    if (questionError || !question) {
      return new Response(JSON.stringify({ error: 'Question not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if question belongs to user
    if (question.student_id !== user.id) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Generate 3 progressive hints using AI
    const systemPrompt = `You are an educational AI assistant generating progressive hints for student questions.

CRITICAL RULES:
1. Generate exactly 3 hints of increasing helpfulness
2. NEVER give away the complete answer
3. Each hint should guide thinking, not solve directly
4. Format as JSON array with structure: [{"level": 1, "hint_text": "..."}, ...]

Hint Level Guidelines:
- Level 1: Concept reminder - What topic/formula/concept is needed?
- Level 2: Step direction - What is the first/next step to take?
- Level 3: Worked example - Show a similar but different problem solved

Student's question: ${question.question_text || 'Question in image'}
${studentAnswer ? `Student's attempt: ${studentAnswer}` : ''}
Academic level: ${question.academic_level}
Subject: ${question.subject}
Topic: ${question.detected_topic || 'General'}`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: 'Generate 3 progressive hints following the guidelines.' }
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
      console.error('AI Gateway error:', aiResponse.status, errorText);
      return new Response(JSON.stringify({ error: 'Failed to generate hints' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiData = await aiResponse.json();
    const hintsText = aiData.choices[0].message.content;
    
    // Parse hints from AI response
    let hints;
    try {
      // Try to extract JSON from the response
      const jsonMatch = hintsText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        hints = JSON.parse(jsonMatch[0]);
      } else {
        // Fallback: split by numbered list
        const lines = hintsText.split('\n').filter((l: string) => l.trim());
        hints = lines.slice(0, 3).map((text: string, idx: number) => ({
          level: idx + 1,
          hint_text: text.replace(/^\d+[\.\)]\s*/, '').trim()
        }));
      }
    } catch (e) {
      console.error('Failed to parse hints:', e);
      // Ultimate fallback
      hints = [
        { level: 1, hint_text: 'Think about which concept or formula applies to this problem.' },
        { level: 2, hint_text: 'Break down the problem into smaller steps and tackle them one by one.' },
        { level: 3, hint_text: 'Try working through a similar example first to understand the approach.' }
      ];
    }

    // Store hints in database
    const hintsToInsert = hints.map((h: any) => ({
      question_id: questionId,
      level: h.level,
      hint_text: h.hint_text,
      revealed_at: new Date().toISOString(),
    }));

    const { error: insertError } = await supabase
      .from('hints')
      .insert(hintsToInsert);

    if (insertError) {
      console.error('Failed to store hints:', insertError);
    }

    // Track DNA hint_used event in background
    const trackDNAHintUsed = async () => {
      try {
        console.log('🧬 Tracking hint_used DNA event for user:', user.id);
        await updateDNAFromEvent(supabase, user.id, {
          event_type: 'hint_used',
          event_source: 'generate-progressive-hints',
          subject: question.subject,
          topic: question.detected_topic || 'General',
          event_data: {
            question_id: questionId,
            hint_count: hints.length,
            hint_levels: hints.map((h: any) => h.level)
          }
        });
        console.log('🧬 DNA hint_used event tracked successfully');
      } catch (error) {
        console.error('🧬 Failed to track DNA hint_used event:', error);
      }
    };

    // Fire and forget DNA tracking (non-blocking)
    trackDNAHintUsed().catch(err => console.error('Background DNA tracking failed:', err));

    return new Response(JSON.stringify({ hints }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in generate-progressive-hints:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});