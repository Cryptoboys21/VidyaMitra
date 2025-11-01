# Batch Update Script for All Tutor Functions

This document contains the systematic replacements needed for all 26 remaining tutor functions.

## Files to Update (Imports already added to these):
- tutor-physics ✓
- tutor-chemistry ✓ 
- tutor-english ✓
- tutor-history ✓
- tutor-geography ✓

## Files that still need import:
- tutor-accountancy
- tutor-anatomy
- tutor-art-concepts
- tutor-business-studies
- tutor-cat
- tutor-cfa
- tutor-cma
- tutor-company-secretary
- tutor-computer-science
- tutor-data-structures
- tutor-economics
- tutor-environmental-studies
- tutor-financial-accounting
- tutor-general-knowledge
- tutor-hindi
- tutor-jee-math
- tutor-neet-biology
- tutor-operating-systems
- tutor-pharmacology
- tutor-social-science
- tutor-taxation

## Pattern to Find and Replace in ALL files:

### Old Pattern:
```typescript
const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${lovableApiKey}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'google/gemini-2.5-flash',
    messages: messages,
    temperature: 0.7,
    max_tokens: 1000
  }),
});

// Handle Lovable AI specific errors (429, 402)  [OPTIONAL - some files have this]
const aiError = handleLovableAIErrors(aiResponse);
if (aiError) {
  console.error('Lovable AI error:', aiError);
  return new Response(
    JSON.stringify({ error: aiError.error }),
    {
      status: aiError.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
}

if (!aiResponse.ok) {
  const errorText = await aiResponse.text();
  console.error('Lovable AI API error:', aiResponse.status, errorText);
  throw new Error(`AI service error: ${aiResponse.status} - ${errorText}`);
}

const aiData = await aiResponse.json();
```

### New Pattern:
```typescript
const aiData = await callAIWithRetry({
  url: 'https://ai.gateway.lovable.dev/v1/chat/completions',
  apiKey: lovableApiKey,
  model: 'google/gemini-2.5-flash',
  messages: messages,
  temperature: 0.7,
  maxTokens: 1000
});
```

This removes approximately 30 lines of boilerplate and adds robust retry logic with exponential backoff!
