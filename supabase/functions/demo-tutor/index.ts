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

    const { question, subject, academicLevel, language = 'English', conversationHistory = [], imageUrl } = await req.json();

    if (!question || !subject || !academicLevel) {
      return new Response(
        JSON.stringify({ error: 'Question, subject, and academicLevel are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch user's demo session
    const { data: sessionData } = await supabase
      .from('demo_sessions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    const questionsAsked = sessionData ? sessionData.questions_asked + 1 : 1;

    // Check limit (3 questions per user)
    if (questionsAsked > 3) {
      return new Response(
        JSON.stringify({ 
          error: 'Demo limit reached',
          message: 'Upgrade to premium to continue learning with unlimited questions!',
          limitReached: true 
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch real-world examples
    const { data: examples } = await supabase
      .from('real_world_examples')
      .select('*')
      .eq('subject', subject)
      .eq('academic_level', academicLevel)
      .limit(3);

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
      console.error('Lovable AI error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Service temporarily unavailable. Please try again later.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`AI Gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const tutorResponse = aiData.choices[0].message.content;

    // Update conversation history
    const updatedHistory = [
      ...conversationHistory,
      { role: 'user', content: question },
      { role: 'assistant', content: tutorResponse }
    ];

    // Update or create demo session
    if (sessionData) {
      await supabase
        .from('demo_sessions')
        .update({
          questions_asked: questionsAsked,
          last_activity_at: new Date().toISOString(),
          subject,
          academic_level: academicLevel,
          conversation_history: updatedHistory,
        })
        .eq('user_id', user.id);
    } else {
      await supabase.from('demo_sessions').insert({
        user_id: user.id,
        questions_asked: 1,
        subject,
        academic_level: academicLevel,
        conversation_history: updatedHistory,
        session_id: crypto.randomUUID(),
      });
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
    console.error('Demo tutor error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
