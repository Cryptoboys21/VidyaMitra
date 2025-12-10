import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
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
    const { questionText, subject, topic, difficulty, attemptedSolution, language } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-progressive-hints-v2');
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

    console.log('Generating progressive hints for:', { subject, topic, difficulty, language });

    const systemPrompt = `You are an expert ${subject} tutor creating PROGRESSIVE HINTS (not solutions).

CRITICAL LANGUAGE RULE:
- Respond EXCLUSIVELY in ${language || 'English'} language
- Every word must be in ${language || 'English'}

Your task: Generate exactly 3 progressive hints that guide the student WITHOUT giving away the answer.

HINT PHILOSOPHY:
🎯 Hint 1 (Gentle Nudge): Point to the concept/method, no specifics
💡 Hint 2 (Concrete Direction): Which formula/approach to use
🔍 Hint 3 (Almost There): Step-by-step guidance, but student must complete

EXAMPLE for "Solve: 2x + 5 = 13"
Hint 1: "Think about inverse operations. What operation is being done to x, and how can you undo it?"
Hint 2: "Start by isolating the term with x. What do you need to do to both sides to remove the constant?"
Hint 3: "Subtract 5 from both sides: 2x = 8. Now, what's the final step to find x?"

${attemptedSolution ? `\nStudent's Attempt:\n${attemptedSolution}\n\nTailor hints based on where they're stuck.` : ''}

Return JSON:
{
  "hints": [
    { "level": 1, "text": "...", "concept": "concept name" },
    { "level": 2, "text": "...", "concept": "concept name" },
    { "level": 3, "text": "...", "concept": "concept name" }
  ],
  "difficulty": "${difficulty || 'medium'}",
  "estimatedTime": "X minutes"
}`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Question: ${questionText}\nSubject: ${subject}\nTopic: ${topic}` }
        ],
        temperature: 0.7,
        max_tokens: 800,
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const aiError = handleLovableAIErrors(response);
      if (aiError) {
        return new Response(
          JSON.stringify({ error: aiError.error }),
          { status: aiError.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      const errorText = await response.text();
      console.error('AI API error:', response.status, errorText);
      throw new Error(`AI service error: ${response.status}`);
    }

    const data = await response.json();
    const hintsData = JSON.parse(data.choices[0].message.content);

    // Log hint generation
    await supabase
      .from('hint_generations')
      .insert({
        student_id: user.id,
        question_text: questionText,
        subject,
        topic,
        difficulty: difficulty || 'medium',
        hints_generated: hintsData.hints,
        language: language || 'English'
      });

    // Track DNA hint_used event in background
    const trackDNAHintUsed = async () => {
      try {
        console.log('🧬 Tracking hint_used DNA event for user:', user.id);
        await updateDNAFromEvent(supabase, user.id, {
          event_type: 'hint_used',
          event_source: 'generate-progressive-hints-v2',
          subject: subject,
          topic: topic || 'General',
          event_data: {
            hint_count: hintsData.hints?.length || 3,
            hint_levels: hintsData.hints?.map((h: any) => h.level) || [1, 2, 3],
            difficulty: difficulty || 'medium',
            had_attempted_solution: !!attemptedSolution
          }
        });
        console.log('🧬 DNA hint_used event tracked successfully');
      } catch (error) {
        console.error('🧬 Failed to track DNA hint_used event:', error);
      }
    };

    // Fire and forget DNA tracking (non-blocking)
    trackDNAHintUsed().catch(err => console.error('Background DNA tracking failed:', err));

    return new Response(
      JSON.stringify(hintsData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error generating progressive hints:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
