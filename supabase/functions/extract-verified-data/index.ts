import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, dataType } = await req.json();

    if (!url || !dataType) {
      return new Response(
        JSON.stringify({ error: 'URL and dataType are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Extracting data from ${url} for type ${dataType}`);

    // Fetch the webpage content
    const pageResponse = await fetch(url);
    const htmlContent = await pageResponse.text();

    // Use Lovable AI to extract structured data
    const prompt = getExtractionPrompt(dataType, htmlContent);

    const aiResponse = await fetch('https://api.lovable.app/v1/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-pro',
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 4000,
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI API error: ${aiResponse.statusText}`);
    }

    const aiData = await aiResponse.json();
    const extractedContent = aiData.choices[0].message.content;

    // Parse the JSON response from AI
    let extractedData;
    try {
      // Try to extract JSON from markdown code blocks if present
      const jsonMatch = extractedContent.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch) {
        extractedData = JSON.parse(jsonMatch[1]);
      } else {
        extractedData = JSON.parse(extractedContent);
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', extractedContent);
      throw new Error('AI returned invalid JSON');
    }

    // Ensure extractedData is an array
    const dataArray = Array.isArray(extractedData) ? extractedData : [extractedData];

    return new Response(
      JSON.stringify({
        success: true,
        extractedData: dataArray,
        confidence: 0.85,
        sourceUrl: url,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in extract-verified-data:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function getExtractionPrompt(dataType: string, htmlContent: string): string {
  const prompts: Record<string, string> = {
    constitutional_facts: `
Extract constitutional facts from the following HTML content. Return ONLY a valid JSON array of objects with these exact fields:
- fact_type: (e.g., "Article", "Amendment", "Schedule")
- reference_number: (e.g., "Article 14", "42nd Amendment")
- title: (brief title)
- description: (detailed description)
- enacted_date: (YYYY-MM-DD format, if available)
- source_citation: (exact citation)

HTML Content (first 5000 chars):
${htmlContent.substring(0, 5000)}

Return ONLY the JSON array, no other text.`,

    historical_facts: `
Extract historical facts from the following HTML content. Return ONLY a valid JSON array of objects with these exact fields:
- event_name: (name of the event)
- event_type: (e.g., "Political", "Military", "Social", "Economic")
- event_date: (YYYY-MM-DD format)
- event_year: (numeric year)
- location: (where it happened)
- description: (detailed description)
- significance: (why it's important)
- source_citation: (exact citation)

HTML Content (first 5000 chars):
${htmlContent.substring(0, 5000)}

Return ONLY the JSON array, no other text.`,

    case_law_database: `
Extract case law information from the following HTML content. Return ONLY a valid JSON array of objects with these exact fields:
- case_name: (full case name)
- case_citation: (official citation)
- court: (e.g., "Supreme Court of India")
- judgment_date: (YYYY-MM-DD format)
- judgment_year: (numeric year)
- bench_strength: (number of judges)
- key_issue: (main legal issue)
- judgment_summary: (summary of judgment)
- importance_level: ("landmark", "high", "medium")
- source_citation: (citation)

HTML Content (first 5000 chars):
${htmlContent.substring(0, 5000)}

Return ONLY the JSON array, no other text.`,

    economic_data: `
Extract economic data from the following HTML content. Return ONLY a valid JSON array of objects with these exact fields:
- data_type: (e.g., "GDP", "Inflation", "Policy", "Scheme")
- title: (title)
- description: (detailed description)
- value: (numeric value, if applicable)
- unit: (e.g., "percentage", "crores", "billion")
- year: (numeric year)
- period: (e.g., "FY 2022-23", "Q1 2023")
- source_organization: (e.g., "Ministry of Finance")
- source_citation: (exact citation)

HTML Content (first 5000 chars):
${htmlContent.substring(0, 5000)}

Return ONLY the JSON array, no other text.`
  };

  return prompts[dataType] || prompts['constitutional_facts'];
}