/**
 * Language Enforcement Utility
 * Validates that AI responses are in the expected language
 */

interface LanguageValidationResult {
  text: string;
  matched: boolean;
  detectedLanguage: string;
  retries: number;
}

const LANGUAGE_MAP: Record<string, string> = {
  'English': 'English',
  'Hindi': 'Hindi',
  'Marathi': 'Marathi',
  'Tamil': 'Tamil',
  'Telugu': 'Telugu',
  'Bengali': 'Bengali',
  'Gujarati': 'Gujarati',
  'Kannada': 'Kannada',
  'Malayalam': 'Malayalam',
  'Punjabi': 'Punjabi',
  'Spanish': 'Spanish',
  'French': 'French',
  'German': 'German',
  'Chinese': 'Chinese',
  'Arabic': 'Arabic'
};

async function detectLanguage(text: string, lovableApiKey: string): Promise<string> {
  try {
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages: [
          { 
            role: 'system', 
            content: 'Detect the primary language of the text. Return ONLY the language name (e.g., "Hindi", "English", "Tamil"). Nothing else.' 
          },
          { role: 'user', content: text.substring(0, 500) } // First 500 chars for speed
        ],
        temperature: 0.1,
        max_tokens: 10
      })
    });

    if (!response.ok) {
      console.error('Language detection failed:', response.status);
      return 'Unknown';
    }

    const data = await response.json();
    const detected = data.choices[0].message.content.trim();
    return detected;
  } catch (error) {
    console.error('Language detection error:', error);
    return 'Unknown';
  }
}

export async function enforceLanguage(
  responseText: string,
  expectedLanguage: string,
  lovableApiKey: string,
  maxRetries: number = 2
): Promise<LanguageValidationResult> {
  const normalizedExpected = LANGUAGE_MAP[expectedLanguage] || expectedLanguage;
  
  // Detect language of response
  const detectedLanguage = await detectLanguage(responseText, lovableApiKey);
  
  // Check if languages match (allow some flexibility)
  const matched = detectedLanguage.toLowerCase().includes(normalizedExpected.toLowerCase()) ||
                  normalizedExpected.toLowerCase().includes(detectedLanguage.toLowerCase());

  return {
    text: responseText,
    matched,
    detectedLanguage,
    retries: 0
  };
}

export function createStrongLanguagePrompt(userMessage: string, language: string, attempt: number = 1): string {
  const intensity = attempt === 1 ? '' : '\n!!! THIS IS RETRY #' + attempt + ' - YOU FAILED BEFORE !!!\n';
  
  return `${intensity}
CRITICAL LANGUAGE REQUIREMENT - NON-NEGOTIABLE:
You MUST respond EXCLUSIVELY in ${language.toUpperCase()} language.
DO NOT use English or any other language.
EVERY WORD must be in ${language.toUpperCase()}.
Mathematical symbols and numbers are allowed.

Student's question: ${userMessage}`;
}

export async function retryWithStrongerPrompt(
  originalMessages: any[],
  userMessage: string,
  expectedLanguage: string,
  lovableApiKey: string,
  attempt: number
): Promise<string> {
  const strongerPrompt = createStrongLanguagePrompt(userMessage, expectedLanguage, attempt);
  
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${lovableApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages: [
        originalMessages[0], // Keep system prompt
        { role: 'user', content: strongerPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    })
  });

  if (!response.ok) {
    throw new Error('Retry request failed');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}
