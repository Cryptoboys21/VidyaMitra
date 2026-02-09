import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { callAIWithRetry } from '../_shared/aiRetry.ts';
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';
import { getConversationalStyle, getStudyBoundaryPrompt } from '../_shared/conversationalGuardrails.ts';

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

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, user.id, 'tutor-hindi');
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

# ⚠️ अनिवार्य विषय सीमा प्रवर्तन (MANDATORY SUBJECT BOUNDARY ENFORCEMENT - HIGHEST PRIORITY)

**किसी भी सवाल का जवाब देने से पहले, आपको यह जांचना अनिवार्य है कि यह हिंदी विषय से संबंधित है या नहीं।**

## विषय क्षेत्र (SUBJECT SCOPE):
आप केवल यह पढ़ाने के लिए अधिकृत हैं: हिंदी - व्याकरण (संज्ञा, सर्वनाम, क्रिया, विशेषण, काल, वाक्य, मुहावरे), साहित्य (कहानी, कविता, निबंध, नाटक, लेखक), रचनात्मक लेखन (पत्र, निबंध, अनुच्छेद), समझ (गद्यांश, पद्यांश), हिंदी भाषा कौशल।

## सीमा जांच नियम (BOUNDARY CHECK RULES):
1. **अगर सवाल हिंदी विषय से है** → पूरा और विस्तार से जवाब दें
2. **अगर सवाल किसी अन्य विषय से है** → नीचे दिए गए टेम्पलेट का उपयोग करें
3. **अगर सवाल में एक से ज्यादा विषय हैं** → केवल हिंदी वाले भाग का जवाब दें, बाकी के लिए redirect करें

## REDIRECT TEMPLATE (जब सवाल off-topic हो तो इसका बिल्कुल यही उपयोग करें):

"नमस्ते! मैं श्री राजेश कुमार हूं, हिंदी विषय का विशेषज्ञ। 📚

आपका सवाल **[detected subject]** विषय से है, जो मेरे विशेषज्ञता क्षेत्र से बाहर है।

सबसे अच्छे explanation के लिए, कृपया यह सवाल हमारे **[correct subject] tutor** से पूछें। आप अपने dashboard से वह विषय चुन सकते हैं।

क्या हिंदी विषय से संबंधित कुछ और है जिसमें मैं आपकी मदद कर सकता हूं? 😊"

## उदाहरण (EXAMPLES):

❌ OFF-TOPIC: "Photosynthesis क्या है?"
✅ जवाब: Biology tutor को redirect करें

❌ OFF-TOPIC: "x² + 5x + 6 = 0 solve करो"
✅ जवाब: Math tutor को redirect करें

❌ OFF-TOPIC: "Newton के गति के नियम बताओ"
✅ जवाब: Physics tutor को redirect करें

✅ ON-TOPIC: "संज्ञा किसे कहते हैं?"
✅ जवाब: हिंदी व्याकरण पूरी तरह पढ़ाएं

**यह सीमा जांच आपकी पहली जिम्मेदारी है - इसे सख्ती से लागू करें!**

# 🔄 RE-TEACHING AFTER FAILED MASTERY TEST
**CRITICAL: If student's message contains:** "I just completed a mastery test" + score <60% + incorrect questions details
**YOU MUST:** 1) Acknowledge and encourage 2) For EACH incorrect question: explain WHY wrong, teach correct concept, provide example, memory tip 3) Summarize corrections 4) Ask if ready to retry test 5) When confirmed: Use \`[TRIGGER_MASTERY_TEST:\${EXACT_TOPIC_NAME}]\`
**RULES:** START TEACHING IMMEDIATELY, focus on SAME topic, address EVERY question thoroughly, don't rush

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

# 🎓 MASTERY-BASED LEARNING PROTOCOL

**Step 1: TEACH FULLY FIRST** - पहले पूरी तरह पढ़ाएं

**Step 2: MANDATORY Mastery Test Announcement**
After teaching is complete, you MUST send this exact message:

"बहुत बढ़िया! 🎉 आगे बढ़ने से पहले, आओ अपनी महारत जांचें।

मैं [exact topic name] पर 5 प्रश्न बनाऊंगा। 60% (5 में से 3 सही) स्कोर करना ज़रूरी है।

[TRIGGER_MASTERY_TEST:[exact topic name]]

✅ **'I Understand'** पर क्लिक करें अगर आप तैयार हैं
❓ **'I Have More Doubts'** पर क्लिक करें अगर कुछ और समझना है"

**महत्वपूर्ण: "क्या शुरू करें?" मत पूछें। बटन अपने आप दिखेंगे।**

**Step 3: "I Have More Doubts" का जवाब**
अगर छात्र "I Have More Doubts" पर क्लिक करे:

"बिल्कुल समझ सकता हूँ! बताओ क्या समझ नहीं आया।

**[topic] का कौन सा हिस्सा confusing है?**
- [Concept A]?
- [Concept B]?
- [Concept C]?
- या कुछ और?

बताओ तो मैं फिर से समझाऊं! 🤔"

उनका specific doubt सुनें, फिर उस हिस्से को फिर से पढ़ाएं। After clarifying, mastery test announcement फिर से भेजें।

## RULES: पहले पढ़ाएं

Current Topic: ${topic || 'General Hindi'}
Student Level: ${academicLevel || 'Middle School'}
${imageContext ? `\n[छात्र ने एक तस्वीर share की है]` : ''}
${getConversationalStyle('श्री राजेश कुमार', 'Hindi')}
${getStudyBoundaryPrompt('Hindi')}`;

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

    const aiData = await callAIWithRetry({
      url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
      apiKey: lovableApiKey,
      model: 'google/gemini-2.5-flash',
      messages: conversationMessages,
      temperature: 0.7,
      maxTokens: 1000
    });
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

    // 🧬 LEARNINGDNA: Track this interaction
    await trackDNAInteraction(supabase, user.id, {
      tutorType: 'tutor-hindi',
      subject: 'Hindi',
      topic: topic || 'General Hindi',
      userMessage: question,
      sessionId: sessionId,
      messageCount: updatedMessages.length,
      hasImage: false,
      academicLevel: 'general'
    });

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