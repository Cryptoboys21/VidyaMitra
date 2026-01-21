

# Fix Plan: Handle Duplicate Answer Submissions Gracefully

## Problem Summary

When students submit an answer in the mastery test, if the backend detects the question was already answered, it throws an error causing the "edge function return 2xx status error" message. This happens due to:

1. Race condition: User can click Submit multiple times before React state updates
2. Backend throws error instead of returning existing result for duplicates
3. Frontend error handling doesn't specifically handle "already answered" case

## Solution: 3-Part Fix

### Part 1: Backend - Return Existing Result Instead of Error

**File:** `supabase/functions/submit-mastery-answer/index.ts`

**Current behavior (lines 100-111):**
```javascript
if (existingResponse) {
  console.log(`Question ${questionId} already answered, skipping duplicate submission`);
  throw new Error('This question has already been answered.');
}
```

**New behavior:**
- Instead of throwing an error, fetch the existing response and return it as success
- This makes duplicate submissions idempotent (safe to retry)

```javascript
if (existingResponse) {
  console.log(`Question ${questionId} already answered, returning existing result`);
  
  // Fetch the existing response details
  const { data: existingResult } = await supabase
    .from('mastery_question_responses')
    .select('is_correct, feedback, score')
    .eq('id', existingResponse.id)
    .single();
  
  // Check if test is completed
  const { count: answeredCount } = await supabase
    .from('mastery_question_responses')
    .select('id', { count: 'exact' })
    .eq('test_session_id', testSessionId);
  
  const totalQuestions = testSession.total_questions || 5;
  const isCompleted = answeredCount >= totalQuestions;
  
  return new Response(
    JSON.stringify({
      success: true,
      is_correct: existingResult?.is_correct || false,
      feedback: existingResult?.feedback || 'Answer already submitted',
      score: existingResult?.score || 0,
      alreadySubmitted: true,  // Flag to tell frontend this was a duplicate
      completed: isCompleted,
      finalScore: isCompleted ? testSession.score : undefined,
      passed: isCompleted ? testSession.passed : undefined
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
```

### Part 2: Frontend - Disable Submit Button Immediately on Click

**File:** `src/components/dashboard/MasteryTestInterface.tsx`

**Current behavior:**
- `isCurrentQuestionSubmitted` check happens at function start
- Button is disabled based on React state which may not update instantly

**New behavior:**
- Add a `pendingSubmitQuestionId` state to track in-flight submissions
- Disable the submit button as soon as clicked (before API call returns)
- This prevents double-clicks entirely

**Changes:**

1. Add new state:
```javascript
const [pendingSubmitQuestionId, setPendingSubmitQuestionId] = useState<string | null>(null);
```

2. Modify `handleSubmitAnswer`:
```javascript
const handleSubmitAnswer = async () => {
  // Prevent double submission during in-flight request
  if (pendingSubmitQuestionId === currentQuestion.id) {
    return;
  }
  
  // ... existing checks ...
  
  setPendingSubmitQuestionId(currentQuestion.id);  // Mark as pending
  setIsSubmitting(true);
  
  try {
    // ... existing API call ...
  } finally {
    setPendingSubmitQuestionId(null);  // Clear pending
    setIsSubmitting(false);
  }
};
```

3. Update button disabled condition:
```javascript
disabled={
  isSubmitting || 
  isCurrentQuestionSubmitted || 
  pendingSubmitQuestionId === currentQuestion.id
}
```

### Part 3: Frontend - Handle "alreadySubmitted" Response Gracefully

**File:** `src/components/dashboard/MasteryTestInterface.tsx`

After the API call succeeds, check if it was a duplicate:

```javascript
if (data.alreadySubmitted) {
  toast.info("This question was already submitted");
  // Still update the UI with the existing result
}
```

This ensures even if a duplicate somehow gets through, the user sees their result without an error.

---

## Files to Change

| File | Change |
|------|--------|
| `supabase/functions/submit-mastery-answer/index.ts` | Return existing result for duplicates instead of error |
| `src/components/dashboard/MasteryTestInterface.tsx` | Add `pendingSubmitQuestionId` state, handle `alreadySubmitted` response |

---

## Why This Will Work

1. **Backend becomes idempotent**: Multiple submissions of the same answer return the same result - no errors
2. **Frontend prevents double-clicks**: The submit button is disabled immediately, not after state updates
3. **Graceful degradation**: Even if a duplicate reaches the backend, both sides handle it smoothly

---

## Acceptance Criteria

1. Clicking "Submit Answer" multiple times quickly does NOT cause an error
2. If an answer was already submitted, the UI shows the existing result (not an error)
3. No "edge function return 2xx status error" messages
4. Test completion works correctly after all questions are answered

