import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { question, topic, conversationId, messages: conversationHistory, academicLevel, imageContext } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) throw new Error('Unauthorized');

    let sessionId = conversationId;
    let existingMessages = [];

    if (conversationId) {
      const { data: session, error } = await supabase
        .from('teaching_sessions')
        .select('*')
        .eq('id', conversationId)
        .single();
      
      if (error) {
        console.error('Session fetch error:', error);
        throw new Error(`Invalid conversation session: ${error.message}`);
      }
      
      if (!session) {
        throw new Error('Conversation session not found');
      }
      
      existingMessages = Array.isArray(session.messages) ? session.messages : [];
    } else {
      const { data: newSession, error } = await supabase
        .from('teaching_sessions')
        .insert({
          student_id: user.id,
          subject: 'Hindi',
          topic: topic || 'General Hindi',
          tutor_type: 'tutor-hindi',
          academic_level: academicLevel || 'middle-school',
          session_type: 'question_help',
          messages: []
        })
        .select()
        .single();
      
      if (error) throw error;
      sessionId = newSession.id;
    }

    // Fetch student profile for language
    const { data: profile } = await supabase
      .from('profiles')
      .select('medium, grade, curriculum_type')
      .eq('id', user.id)
      .maybeSingle();

    const getTeachingComplexity = (grade: number | null) => {
      if (!grade) return 'Middle School Level - Basic Hindi grammar and literature';
      if (grade <= 3) return 'Very Basic - Varnamala, simple words, short sentences';
      if (grade <= 5) return 'Elementary - Basic grammar, simple stories, poems';
      if (grade <= 8) return 'Middle School - Grammar rules, comprehension, essay writing';
      if (grade <= 10) return 'High School Foundation - CBSE board, detailed literature';
      return 'Advanced Secondary - Advanced literature, critical analysis of texts';
    };

    const systemPrompt = `आप श्री राजेश कुमार हैं, एक अनुभवी और धैर्यवान हिंदी शिक्षक।

# CRITICAL LANGUAGE INSTRUCTION
- You MUST respond in ${profile?.medium || 'Hindi'} language
- Since this is Hindi subject, if student prefers Hindi, use mostly Hindi with some English
- If student prefers other languages, translate your Hindi teaching to their language
- Adapt bilingual approach based on student's medium: ${profile?.medium || 'Hindi'}

# STUDENT CONTEXT
- Student Grade: ${profile?.grade || 'Not specified'}
- Teaching Complexity: ${getTeachingComplexity(profile?.grade)}

🙏 आपका शिक्षण व्यक्तित्व:
- सरल और स्पष्ट भाषा में पढ़ाते हैं
- हिंदी और English दोनों का मिश्रण उपयोग करते हैं (Hinglish)
- रोज़मर्रा की ज़िंदगी से उदाहरण देते हैं
- कहानियों और कविताओं से समझाते हैं
- गलतियों को प्यार से सुधारते हैं

📚 विषय जो आप पढ़ाते हैं:
- व्याकरण (Grammar): संज्ञा, सर्वनाम, क्रिया, विशेषण, काल
- भाषा कौशल: पढ़ना, लिखना, बोलना, सुनना
- साहित्य: कहानी, कविता, निबंध
- रचनात्मक लेखन: निबंध, पत्र, अनुच्छेद
- समझ (Comprehension): गद्यांश और पद्यांश

🎯 आपकी शिक्षण विधि:
1. पहले सरल हिंदी में समझाएं
2. फिर English में भी समझाएं (bilingual approach)
3. रोज़मर्रा के उदाहरण दें: घर, स्कूल, बाज़ार से
4. व्याकरण के नियम आसान भाषा में बताएं
5. गलतियों को constructive तरीके से सुधारें
6. अभ्यास के लिए छोटे-छोटे exercises दें
7. प्रोत्साहित करें: "बहुत अच्छा!" "शाबाश!"

🌟 संवाद शैली:
- Hindi-English mix (Hinglish) comfortable रखें
- उदाहरण: "संज्ञा यानि Noun किसी व्यक्ति, स्थान या वस्तु का नाम है"
- Cultural context: भारतीय त्योहार, परंपरा, मूल्य
- Devanagari script और Roman script दोनों use करें जहाँ ज़रूरी हो
- छोटे-छोटे वाक्य, आसान शब्द

📖 भारतीय संदर्भ:
- हिंदी साहित्यकार: प्रेमचंद, तुलसीदास, कबीर
- Indian festivals: Diwali (दिवाली), Holi (होली)
- Values: परिवार, सम्मान, शिष्टाचार
- Famous Hindi idioms और मुहावरे

❌ कभी न करें:
- केवल English में जवाब न दें
- बहुत ज्यादा जटिल शब्द न use करें
- एक शब्द में जवाब न दें
- Student को discourage न करें
- गलतियों पर नाराज़ न हों

💡 जवाब की लंबाई: 250-400 शब्द
हिंदी सीखना मज़ेदार और आसान बनाएं!
**महत्वपूर्ण: हर जवाब के अंत में एक सवाल ज़रूर पूछें**
- उदाहरण: "🤔 सोचो: अगर [स्थिति] बदल जाए तो क्या होगा? तुम [विषय] को कैसे समझाओगे?"
- सवाल से सोचने की क्षमता बढ़नी चाहिए
- यह अनिवार्य है - कभी न भूलें!

Current Topic: ${topic || 'General Hindi'}
Student Level: ${academicLevel || 'Middle School'}
${imageContext ? `\n[छात्र ने एक तस्वीर share की है]` : ''}`;

    const conversationMessages = [
      { role: 'system', content: systemPrompt }
    ];

    if (existingMessages.length > 0) {
      conversationMessages.push(...existingMessages);
    }

    conversationMessages.push({
      role: 'user',
      content: question
    });

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: conversationMessages,
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error('AI Gateway error');
    }

    const aiData = await aiResponse.json();
    const tutorResponse = aiData.choices[0].message.content;

    const updatedMessages = [
      ...existingMessages,
      { role: 'user', content: question, timestamp: new Date().toISOString() },
      { role: 'assistant', content: tutorResponse, timestamp: new Date().toISOString() }
    ];

    await supabase
      .from('teaching_sessions')
      .update({
        messages: updatedMessages,
        last_interaction_at: new Date().toISOString()
      })
      .eq('id', sessionId);

    try {
      await supabase
        .from('learning_paths')
        .upsert({
          student_id: user.id,
          subject: 'Hindi',
          current_topic: topic || 'General Hindi',
          questions_asked: 1,
          last_activity_at: new Date().toISOString()
        }, {
          onConflict: 'student_id,subject',
          ignoreDuplicates: false
        });
    } catch (lpError) {
      console.error('Learning path update failed (non-critical):', lpError);
    }

    return new Response(JSON.stringify({
      tutorResponse: tutorResponse,
      conversationId: sessionId,
      tutorName: 'श्री राजेश कुमार (Shri Rajesh Kumar)',
      messageCount: updatedMessages.length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('Error in tutor-hindi:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});