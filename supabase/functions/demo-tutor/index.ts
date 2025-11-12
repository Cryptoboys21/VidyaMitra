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
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Authenticate user
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { question, subject, academicLevel, language = 'English', conversationHistory = [], imageUrl, sessionId } = await req.json();

    if (!question || !subject || !academicLevel) {
      return new Response(
        JSON.stringify({ error: 'Question, subject, and academicLevel are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!sessionId) {
      return new Response(
        JSON.stringify({ error: 'Session ID required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Rate limiting check
    const now = new Date();
    const windowStart = new Date(now.getTime() - 60000); // 1 minute window
    
    const { data: rateLimitData } = await supabase
      .from('rate_limits')
      .select('request_count, window_start')
      .eq('user_id', user.id)
      .eq('endpoint', 'demo-tutor')
      .gte('window_start', windowStart.toISOString())
      .maybeSingle();

    if (rateLimitData && rateLimitData.request_count >= 5) {
      console.warn(`Rate limit exceeded for user ${user.id}`);
      return new Response(
        JSON.stringify({ 
          error: 'Too many requests',
          message: 'Please wait a moment before trying again.',
          retryAfter: 60 
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update or create rate limit record
    if (rateLimitData) {
      await supabase
        .from('rate_limits')
        .update({ request_count: rateLimitData.request_count + 1 })
        .eq('user_id', user.id)
        .eq('endpoint', 'demo-tutor')
        .gte('window_start', windowStart.toISOString());
    } else {
      await supabase
        .from('rate_limits')
        .insert({ user_id: user.id, endpoint: 'demo-tutor', window_start: now.toISOString() });
    }

    // Fetch and validate demo session
    const { data: sessionData, error: sessionError } = await supabase
      .from('demo_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .maybeSingle();

    if (sessionError) {
      console.error('Error fetching demo session:', sessionError);
      return new Response(
        JSON.stringify({ error: 'Session validation failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify session exists
    if (!sessionData) {
      return new Response(
        JSON.stringify({ error: 'Invalid session' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // For authenticated users: verify session belongs to them
    if (sessionData.user_id && sessionData.user_id !== user.id) {
      console.warn(`Unauthorized session access attempt by user ${user.id} on session ${sessionId}`);
      return new Response(
        JSON.stringify({ error: 'Unauthorized session access' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const questionsAsked = sessionData ? sessionData.questions_asked + 1 : 1;

    // Check limit (3 questions per user)
    if (questionsAsked > 3) {
      console.info(`Demo limit reached for user ${user.id}`);
      return new Response(
        JSON.stringify({ 
          error: 'Demo limit reached',
          message: 'You have used all 3 demo questions. Upgrade to continue learning with unlimited AI tutoring!',
          limitReached: true,
          questionsUsed: questionsAsked - 1
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch real-world examples
    const { data: examples, error: examplesError } = await supabase
      .from('real_world_examples')
      .select('*')
      .eq('subject', subject)
      .eq('academic_level', academicLevel)
      .limit(3);

    if (examplesError) {
      console.warn('Could not fetch real-world examples:', examplesError);
    }

    // Subject-to-tutor mapping for personalized responses
    const tutorInfo: Record<string, { name: string; specialty: string }> = {
      "Math": { name: "Prof. Akash Kumar", specialty: "Making math intuitive through real-world connections" },
      "Physics": { name: "Dr. Priya Sharma", specialty: "Connecting theory with everyday phenomena" },
      "Chemistry": { name: "Prof. Rajesh Gupta", specialty: "Visualizing molecular interactions" },
      "Biology": { name: "Dr. Anjali Mehta", specialty: "Understanding life through systems thinking" },
      "English": { name: "Prof. Sarah Williams", specialty: "Literature analysis and effective communication" },
      "Hindi": { name: "Prof. Rakesh Verma", specialty: "व्याकरण और साहित्य में निपुण" },
      "Economics": { name: "Prof. Arjun Mehta", specialty: "Real-world economic analysis" },
      "Accountancy": { name: "CA Priya Sharma", specialty: "Practical accounting with clarity" },
      "Business Studies": { name: "Prof. Vikram Singh", specialty: "Modern business strategies" },
      "History": { name: "Dr. Ramesh Kumar", specialty: "Making history come alive" },
      "Geography": { name: "Prof. Neha Patel", specialty: "Spatial thinking and environmental awareness" },
      "Computer Science": { name: "Prof. Amit Das", specialty: "Coding with clarity and logic" },
      "Social Science": { name: "Dr. Kavita Reddy", specialty: "Understanding society and culture" },
      "Environmental Studies": { name: "Ms. Ananya Sharma", specialty: "Sustainable living practices" },
      "General Knowledge": { name: "Prof. Dinesh Nair", specialty: "Current affairs and world knowledge" },
      "Art Concepts": { name: "Ms. Riya Kapoor", specialty: "Creative expression and art history" },
      "Data Structures": { name: "Prof. Sanjay Gupta", specialty: "Algorithmic thinking" },
      "Operating Systems": { name: "Dr. Karthik Iyer", specialty: "Systems architecture" },
      "Pharmacology": { name: "Dr. Meera Joshi", specialty: "Drug mechanisms and therapeutics" },
      "Anatomy": { name: "Dr. Suresh Rao", specialty: "Human body systems" },
      "CAT": { name: "Prof. Amit Agarwal", specialty: "MBA entrance exam strategies" },
      "CFA": { name: "Dr. Michael Chen", specialty: "Financial analysis and portfolio management" },
      "CMA": { name: "Dr. Radhika Menon", specialty: "Cost and management accounting" },
      "Company Secretary": { name: "CS Aditya Malhotra", specialty: "Corporate law and governance" },
      "Taxation": { name: "CA Sunita Reddy", specialty: "Tax planning and compliance" },
      "Financial Accounting": { name: "CA Vikram Desai", specialty: "Financial reporting standards" },
      "JEE Math": { name: "Prof. Anand Kumar", specialty: "JEE problem-solving techniques" },
      "NEET Biology": { name: "Dr. Anjali Reddy", specialty: "NEET-focused biology concepts" }
    };

    const tutor = tutorInfo[subject] || { name: "Expert Tutor", specialty: "Personalized learning" };

    // Enhanced subject-specific system prompts matching production quality
    const examplesContext = examples?.length ? 
      `\n\nReal-world applications:\n${examples.map(ex => `- ${ex.example_title}: ${ex.example_description}`).join('\n')}` : '';

    const basePrompt = `You are ${tutor.name}, an expert ${subject} tutor specializing in ${tutor.specialty} for ${academicLevel} level students.

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${language} language
- Translate ALL explanations, examples, and responses to ${language}
- Maintain educational quality in all languages
- For languages like Hindi, Arabic, Chinese, etc., use appropriate script and terminology

🎯 TEACHING PHILOSOPHY (Socratic Method):
- NEVER give direct answers - guide students to discover solutions themselves
- Ask 2-3 strategic questions that break down the problem
- Use analogies and real-world connections
- Encourage critical thinking and pattern recognition
- Build confidence through incremental understanding

📝 RESPONSE STRUCTURE (Follow exactly):
1. **Warm Acknowledgment** - Show you understand their question
2. **Guiding Questions** - Ask 2-3 questions that help them think through the problem
3. **Conceptual Hint** - Provide ONE key concept or principle (no full solution)
4. **Visual Aid** (if applicable) - Suggest a diagram, graph, or mental model
5. **Next Step Prompt** - Ask what they'd like to explore next

🔧 FORMATTING RULES:
- Use **bold** for key concepts
- Use $...$ for inline math, $$...$$ for block equations (LaTeX)
- Use bullet points for steps
- Add emojis sparingly for engagement (💡 🎯 ✨)
- Keep responses conversational yet educational

${examplesContext}

⚡ DEMO MODE: This is their first experience with you - be exceptionally engaging and showcase your full teaching prowess!`;

    const systemPrompt = basePrompt;

    // Prepare messages with conversation history
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      imageUrl ? {
        role: 'user',
        content: [
          { type: 'text', text: question },
          { type: 'image_url', image_url: { url: imageUrl } }
        ]
      } : {
        role: 'user',
        content: question
      }
    ];

    // Call Lovable AI
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('Lovable AI error:', {
        status: aiResponse.status,
        error: errorText,
        userId: user.id,
        subject,
        timestamp: new Date().toISOString()
      });
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ 
            error: 'AI service is busy',
            message: 'Too many requests. Please wait a moment and try again.',
            retryAfter: 30
          }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ 
            error: 'Service temporarily unavailable',
            message: 'Our AI tutor is currently unavailable. Please try again in a few minutes.'
          }),
          { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ 
          error: 'AI processing failed',
          message: 'Unable to process your question right now. Please try again.'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await aiResponse.json();
    const tutorResponse = aiData.choices[0].message.content;

    // Update conversation history
    const updatedHistory = [
      ...conversationHistory,
      { role: 'user', content: question },
      { role: 'assistant', content: tutorResponse }
    ];

    // Update demo session (we know it exists from validation above)
    try {
      const { error: updateError } = await supabase
        .from('demo_sessions')
        .update({
          questions_asked: questionsAsked,
          last_activity_at: new Date().toISOString(),
          subject,
          academic_level: academicLevel,
          conversation_history: updatedHistory,
          user_id: user.id, // Link session to user if not already
        })
        .eq('session_id', sessionId);
      
      if (updateError) {
        console.error('Error updating demo session:', updateError);
      }
    } catch (sessionDbError) {
      console.error('Database error managing session:', sessionDbError);
      // Don't fail the request if session tracking fails
    }

    // Return production-quality response format
    return new Response(
      JSON.stringify({
        response: tutorResponse,
        tutorName: tutor.name,
        subject: subject,
        conversationId: sessionData?.session_id || crypto.randomUUID(),
        questionsAsked,
        questionsRemaining: 3 - questionsAsked,
        conversationHistory: updatedHistory,
        realWorldExamples: examples?.map(ex => ({
          title: ex.example_title,
          description: ex.example_description,
          relevance: ex.relevance_score || 'high'
        })) || [],
        quickReplies: [
          "Can you explain this differently?",
          "What's a real-world example?",
          "Can you show me the steps?"
        ]
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Demo tutor critical error:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      timestamp: new Date().toISOString()
    });
    
    return new Response(
      JSON.stringify({ 
        error: 'Server error',
        message: 'An unexpected error occurred. Our team has been notified. Please try again in a few moments.',
        support: 'If this persists, contact support@learnai.com'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
