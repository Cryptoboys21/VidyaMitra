import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { buildEducationalPrompt, extractLabels, createTopicHash } from '../_shared/diagramGeneration.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic, subject, gradeLevel, style = 'labeled', language = 'English' } = await req.json();
    
    if (!topic || !subject) {
      return new Response(JSON.stringify({ 
        error: 'Missing required fields: topic and subject are required' 
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Create hash for caching
    const topicHash = await createTopicHash(topic, subject, gradeLevel || 'general');
    
    console.log(`[generate-science-diagram] Checking cache for hash: ${topicHash}`);
    
    // Check cache first
    const { data: cached, error: cacheError } = await supabase
      .from('generated_diagrams')
      .select('*')
      .eq('topic_hash', topicHash)
      .maybeSingle();
    
    if (cacheError) {
      console.error('Cache lookup error:', cacheError);
    }
    
    if (cached && cached.image_url) {
      console.log(`[generate-science-diagram] Cache HIT for: ${topic}`);
      
      // Update usage count (fire-and-forget)
      supabase
        .from('generated_diagrams')
        .update({ usage_count: (cached.usage_count || 1) + 1 })
        .eq('id', cached.id)
        .then(() => {});
      
      return new Response(JSON.stringify({
        imageUrl: cached.image_url,
        caption: cached.caption,
        labels: cached.labels || [],
        cached: true,
        generationTime: 0
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    
    console.log(`[generate-science-diagram] Cache MISS - Generating diagram for: ${topic}`);
    
    // Generate new diagram
    const startTime = Date.now();
    
    const diagramPrompt = buildEducationalPrompt(
      topic, 
      subject, 
      gradeLevel || 'High School', 
      style, 
      language
    );
    
    console.log(`[generate-science-diagram] Calling AI image generation...`);
    
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-image',
        messages: [{ role: 'user', content: diagramPrompt }],
        modalities: ['image', 'text']
      })
    });
    
    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error(`AI service error: ${aiResponse.status}`, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ 
          error: 'Rate limit exceeded. Please try again later.',
          fallback: true 
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ 
          error: 'AI credits exhausted. Please contact support.',
          fallback: true 
        }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      
      throw new Error(`AI service error: ${aiResponse.status}`);
    }
    
    const data = await aiResponse.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    const caption = data.choices?.[0]?.message?.content || `Educational diagram: ${topic}`;
    
    if (!imageUrl) {
      console.error('[generate-science-diagram] No image in AI response:', JSON.stringify(data).slice(0, 500));
      return new Response(JSON.stringify({ 
        error: 'No image generated. AI returned text only.',
        caption: caption,
        fallback: true 
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    
    const generationTime = Date.now() - startTime;
    const labels = extractLabels(caption);
    
    console.log(`[generate-science-diagram] Image generated in ${generationTime}ms`);
    
    // Cache the result (fire-and-forget)
    supabase.from('generated_diagrams').insert({
      topic_hash: topicHash,
      topic,
      subject,
      grade_level: gradeLevel || 'general',
      image_url: imageUrl,
      caption,
      labels,
      generation_time_ms: generationTime
    }).then(({ error }) => {
      if (error) {
        console.error('Failed to cache diagram:', error);
      } else {
        console.log('[generate-science-diagram] Diagram cached successfully');
      }
    });
    
    return new Response(JSON.stringify({
      imageUrl,
      caption,
      labels,
      cached: false,
      generationTime
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
    
  } catch (error: any) {
    console.error('Diagram generation error:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Unknown error occurred',
      fallback: true 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
