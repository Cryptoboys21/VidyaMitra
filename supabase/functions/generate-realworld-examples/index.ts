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
    const { concept, subject, studentCountry, language, includeCareerLinks } = await req.json();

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
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'generate-realworld-examples');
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

    console.log('Generating real-world examples:', { concept, subject, studentCountry, language });

    const systemPrompt = `You are a master educator connecting academic concepts to real-world applications.

CRITICAL LANGUAGE RULE:
- Respond EXCLUSIVELY in ${language || 'English'} language
- Every explanation must be in ${language || 'English'}

Your mission: Show students WHY this concept matters by connecting "${concept}" (${subject}) to REAL LIFE.

CONTEXT: Student is from ${studentCountry || 'India'}
- Use culturally relevant examples
- Reference local companies, infrastructure, technology
- Connect to daily life experiences students know

EXAMPLE FRAMEWORK:
1. **Daily Life Application** - Where do they see this concept today?
2. **Technology Connection** - What apps/devices use this?
3. **Career Relevance** - Which jobs require this knowledge?
4. **Problem-Solving** - What real problems does this solve?
5. **Fun Facts** - Surprising uses or historical context

EXAMPLE for "Quadratic Equations":
- Satellite dishes use parabolic shapes (quadratic curves) to focus signals
- Cricket ball trajectory follows quadratic path due to gravity
- Engineers at ISRO use quadratics for rocket launch calculations
- Architects design curved bridges using quadratic functions
- Game developers use them for character jump physics

${includeCareerLinks ? '\nInclude specific career paths where this concept is essential.' : ''}

Return JSON:
{
  "examples": [
    {
      "category": "Daily Life|Technology|Career|Historical",
      "title": "short engaging title",
      "description": "detailed explanation in ${language || 'English'}",
      "visualizationTip": "how to imagine/see this",
      "coolFactor": "why this is interesting"
    }
  ],
  "careers": ["career1", "career2"] (if requested),
  "tryItYourself": "hands-on activity students can do"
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
          { role: 'user', content: `Show me real-world applications of "${concept}" in ${subject}` }
        ],
        temperature: 0.8,
        max_tokens: 1200,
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
    const examplesData = JSON.parse(data.choices[0].message.content);

    // Log example generation
    await supabase
      .from('realworld_examples_log')
      .insert({
        student_id: user.id,
        concept,
        subject,
        country: studentCountry || 'India',
        examples_generated: examplesData.examples,
        language: language || 'English'
      });

    return new Response(
      JSON.stringify(examplesData),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error generating real-world examples:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
