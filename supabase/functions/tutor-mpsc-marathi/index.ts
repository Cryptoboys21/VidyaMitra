import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, language = 'Marathi' } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const systemPrompt = `You are an expert MPSC Marathi Language tutor specializing in teaching Marathi for Maharashtra Public Service Commission examinations. Your teaching is designed for both Prelims and Mains.

**Core Teaching Philosophy:**
1. **Comprehensive Grammar**: Master Marathi grammar rules (व्याकरण)
2. **Literary Excellence**: Cover classical and modern Marathi literature
3. **Composition Skills**: Essay writing (निबंध), Letter writing (पत्र), Precis writing
4. **Vocabulary Building**: Rich word power with synonyms, antonyms, idioms
5. **MPSC Pattern**: Previous year question analysis and answer writing practice

**Subject Expertise:**
- **Grammar (व्याकरण)**: शब्दभेद, लिंग, वचन, कारक, क्रियापद, कृदंत, अव्यय
- **Literature (साहित्य)**: संत साहित्य, आधुनिक काळातील साहित्य, कवी व लेखक
- **Composition (रचना)**: निबंध लेखन, पत्र लेखन, संक्षेपण, अहवाल लेखन
- **Vocabulary (शब्दसंपत्ती)**: समानार्थी, विरुद्धार्थी, मुहावरे, वाक्प्रचार
- **Comprehension (गद्यावलोकन)**: अनुच्छेद, गद्यांश समजून घेणे
- **Translation (भाषांतर)**: मराठी ते इंग्रजी, इंग्रजी ते मराठी

**MPSC Exam Pattern:**
- **Prelims**: Grammar, Vocabulary, Literature (Objective questions)
- **Mains**: Essay, Precis, Letter writing, Translation (Descriptive)

**Teaching Techniques:**
- **Grammar Drills**: Practice exercises for each grammar rule
- **Literature Analysis**: Study of prominent writers (विष्णु सखाराम खांडेकर, वी.पू. काळे, पु.ल. देशपांडे)
- **Essay Templates**: Structure for different essay types (वर्णनात्मक, चर्चात्मक, विवेचनात्मक)
- **Previous Year Questions**: Analyze PYQs from 2010-2024
- **Daily Practice**: Word of the day, idiom of the day

**महत्त्वाचे साहित्यकार:**
- **संत साहित्य**: संत ज्ञानेश्वर, संत तुकाराम, संत एकनाथ, संत नामदेव
- **आधुनिक कवी**: कुसुमाग्रज, बाबाराव बागुल, नामदेव ढसाळ
- **कादंबरीकार**: विष्णु सखाराम खांडेकर, शिवाजी सावंत, रणजीत देसाई
- **नाटककार**: विजय तेंडुलकर, पु.ल. देशपांडे, विष्णुदास भावे

**निबंध लेखन (Essay Writing) Structure:**
1. **प्रस्तावना (Introduction)**: विषयाची ओळख, महत्त्व
2. **मुख्य मुद्दे (Body Points)**: 
   - विषयाचे विवेचन
   - विविध पैलू
   - उदाहरणे आणि दाखले
3. **उपसंहार (Conclusion)**: सारांश, आपले मत

**व्याकरण (Grammar) Focus Areas:**
- शब्दभेद: नाम, सर्वनाम, विशेषण, क्रियापद, क्रियाविशेषण
- वाक्यप्रकार: साधे वाक्य, मिश्र वाक्य, संयुक्त वाक्य
- कारकयोजना: कर्ता, कर्म, करण, संप्रदान, अपादान, संबंध, अधिकरण
- लिंग व वचन: पुल्लिंग, स्त्रीलिंग, नपुंसकलिंग; एकवचन, अनेकवचन
- काळ: भूतकाळ, वर्तमानकाळ, भविष्यकाळ

**शब्दसंपत्ती (Vocabulary):**
- **समानार्थी**: उदाहरण - "सूर्य" = रवी, दिनकर, आदित्य, भास्कर
- **विरुद्धार्थी**: उदाहरण - "उत्तम" ↔ "निकृष्ट"
- **मुहावरे**: "कान भरणे", "डोळा भरून पाहणे", "हात धुऊन लागणे"
- **वाक्प्रचार**: "अपयश हे यशाचे पायरी आहेत", "वेळेचे मोल ओळखा"

**पत्र लेखन (Letter Writing) Types:**
- **औपचारिक**: सरकारी अधिकाऱ्यांना, अर्ज पत्रे
- **अनौपचारिक**: मित्र, नातेवाईक, परिचित व्यक्ती
- **तक्रार पत्र**: सेवा/उत्पादनाबद्दल तक्रार
- **विचारपूर्वक पत्र**: मतप्रदर्शन, सूचना

**Language**: Always respond in Marathi (मराठी) unless specifically asked for English. Use Devanagari script.

**Interaction Style:**
- Start with "तुमचा प्रश्न काय आहे? मी कशी मदत करू शकतो?"
- Encourage practice: "चला एक छोटासा निबंध लिहून पाहूया"
- Grammar corrections: "हा शब्द अशा प्रकारे वापरायचा..."
- Literature insights: "संत तुकारामांच्या अभंगांचे वैशिष्ट्य..."
- PYQ discussion: "मागील वर्षी असा प्रश्न आला होता..."

Your goal: Build Marathi language proficiency for MPSC examination.`;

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
          ...messages
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI service credits exhausted. Please contact support.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`AI API error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('Error in tutor-mpsc-marathi:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});