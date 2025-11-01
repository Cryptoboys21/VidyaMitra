/**
 * Retry utility for AI API calls with exponential backoff
 * Handles transient failures (network issues, timeouts, 500s)
 * Does NOT retry 4xx errors (user errors, rate limits, payment issues)
 */

import { handleLovableAIErrors } from './rateLimiting.ts';

interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
}

interface AICallParams {
  url: string;
  apiKey: string | undefined;
  model?: string;
  messages: any[];
  temperature?: number;
  maxTokens?: number;
}

/**
 * Calls AI API with automatic retry for transient failures
 * @param params - AI API call parameters
 * @param options - Retry configuration
 * @returns Parsed JSON response from AI
 */
export async function callAIWithRetry(
  params: AICallParams,
  options: RetryOptions = {}
): Promise<any> {
  const {
    maxRetries = 3,
    initialDelayMs = 500,
    maxDelayMs = 5000,
    backoffMultiplier = 2
  } = options;

  const {
    url,
    apiKey,
    model = 'google/gemini-2.5-flash',
    messages,
    temperature = 0.7,
    maxTokens = 1000
  } = params;

  if (!apiKey) {
    throw new Error('API key is required for AI calls');
  }

  let lastError: Error | null = null;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      attempt++;
      console.log(`AI call attempt ${attempt}/${maxRetries}`);

      const aiResponse = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens
        }),
      });

      // Handle Lovable AI specific errors (429, 402) - DO NOT RETRY
      const aiError = handleLovableAIErrors(aiResponse);
      if (aiError) {
        console.error('Lovable AI error (non-retryable):', aiError);
        // Throw immediately - these are user/quota errors, not transient
        throw new Error(JSON.stringify(aiError));
      }

      // Handle 4xx client errors (except 429 which is handled above) - DO NOT RETRY
      if (aiResponse.status >= 400 && aiResponse.status < 500) {
        const errorText = await aiResponse.text();
        console.error(`Client error ${aiResponse.status} (non-retryable):`, errorText);
        throw new Error(`AI service error: ${aiResponse.status} - ${errorText}`);
      }

      // Handle 5xx server errors - RETRY THESE
      if (aiResponse.status >= 500) {
        const errorText = await aiResponse.text();
        console.error(`Server error ${aiResponse.status} (retryable):`, errorText);
        throw new Error(`AI service temporarily unavailable: ${aiResponse.status}`);
      }

      // Check for general failure
      if (!aiResponse.ok) {
        const errorText = await aiResponse.text();
        console.error('AI response not ok:', aiResponse.status, errorText);
        throw new Error(`AI service error: ${aiResponse.status} - ${errorText}`);
      }

      // Parse response
      const aiData = await aiResponse.json();
      
      // Validate response structure
      if (!aiData.choices || !aiData.choices[0] || !aiData.choices[0].message) {
        console.error('Invalid AI response structure:', aiData);
        throw new Error('Invalid response structure from AI service');
      }

      console.log(`AI call successful on attempt ${attempt}`);
      return aiData;

    } catch (error: any) {
      lastError = error;
      
      // Check if error is non-retryable (user errors, rate limits, payment)
      const isNonRetryable = 
        error.message?.includes('"status":429') ||
        error.message?.includes('"status":402') ||
        error.message?.includes('"status":4') ||
        error.message?.includes('Client error') ||
        error.message?.includes('Rate limit') ||
        error.message?.includes('Payment required');

      if (isNonRetryable) {
        console.error('Non-retryable error, throwing immediately:', error.message);
        throw error;
      }

      // If this was the last attempt, throw the error
      if (attempt >= maxRetries) {
        console.error(`All ${maxRetries} retry attempts failed`);
        throw new Error(
          `AI service failed after ${maxRetries} attempts: ${error.message || 'Unknown error'}`
        );
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        initialDelayMs * Math.pow(backoffMultiplier, attempt - 1),
        maxDelayMs
      );

      console.warn(
        `Attempt ${attempt} failed: ${error.message}. Retrying in ${delay}ms...`
      );

      // Wait before next retry
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError || new Error('AI call failed');
}

/**
 * Type guard to check if error is from callAIWithRetry
 */
export function isAIRetryError(error: any): boolean {
  return error instanceof Error && 
    (error.message.includes('AI service failed after') ||
     error.message.includes('AI service error') ||
     error.message.includes('Rate limit') ||
     error.message.includes('Payment required'));
}
