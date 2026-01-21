
# Fix Plan: Create Fresh Test Sessions for Each Retake

## Root Cause Analysis

The "Answer already submitted" error occurs because the system **reuses existing `in_progress` test sessions** instead of creating fresh ones for each test attempt. This was originally implemented to prevent AI token waste and blank screens, but it causes a critical UX issue where students see their old answers.

**Evidence from code:**
- `supabase/functions/generate-mastery-test/index.ts:130-155`: Checks for existing `in_progress` sessions and returns them
- `supabase/functions/submit-mastery-answer/index.ts:100-144`: Idempotency check finds old answers in reused sessions
- Students expect a "retake" to be a fresh test, but get their old progress instead

---

## Solution: Force Fresh Sessions for Retakes

### Option A: Always Create New Sessions (Recommended)

**Pros:**
- Simple, predictable behavior
- Each test attempt is independent
- Students can retry unlimited times
- No confusion about "resumed" vs "new" tests

**Cons:**
- Uses more AI tokens (but this is acceptable for mastery tests)
- More database records

**Implementation:**
1. Remove the "resume session" logic entirely from `generate-mastery-test`
2. Always create a new `mastery_test_sessions` record
3. Mark any old `in_progress` sessions as `abandoned` before creating the new one

---

### Option B: Add "Retake" vs "Resume" Button (More Complex)

**Pros:**
- Saves AI tokens
- Allows students to genuinely resume if they left mid-test

**Cons:**
- More complex UX
- Requires frontend changes to show two buttons
- Students might not understand the difference

**Implementation:**
1. Add a `regenerate: true` flag to the edge function call when user explicitly wants a new test
2. Show "Resume Previous Test" vs "Start New Test" buttons in the UI
3. Only resume if the student explicitly chooses to

---

## Recommended Solution: Option A (Always Fresh)

Since mastery tests are meant to **evaluate current knowledge**, we should always create fresh sessions. The current "resume" behavior is confusing and breaks the retake experience.

---

## Implementation Steps

### Step 1: Modify `generate-mastery-test` Edge Function

**File:** `supabase/functions/generate-mastery-test/index.ts`

**Changes:**

1. **Before creating a new session, mark old sessions as abandoned:**
   ```typescript
   // Mark any old in_progress sessions as abandoned (student is starting fresh)
   const { error: abandonError } = await supabase
     .from('mastery_test_sessions')
     .update({ 
       status: 'abandoned',
       completed_at: new Date().toISOString()
     })
     .eq('student_id', user.id)
     .eq('subject', subject)
     .eq('topic', topic)
     .eq('status', 'in_progress');
   
   if (abandonError) {
     console.error('[MASTERY-TEST] Failed to abandon old sessions:', abandonError);
   }
   ```

2. **Remove the session resumption logic (lines 130-155):**
   - Delete the entire `if (!regenerate) { ... }` block
   - Always proceed to create a new session

3. **Always generate fresh questions:**
   - Keep the AI question generation logic
   - Create new `mastery_test_sessions` record every time

**Result:** Every click on "Take Mastery Test" creates a brand new session with fresh questions.

---

### Step 2: Update Frontend to Remove Confusion

**File:** `src/components/dashboard/TutorChat.tsx`

**Changes:**

1. **Remove the `regenerate: false` flag (line 635):**
   ```typescript
   // OLD:
   body: {
     subject: normalizedSubject,
     topic: masteryTestTopic || topic,
     regenerate: false, // Always explicit - never regenerate from UI
   }
   
   // NEW:
   body: {
     subject: normalizedSubject,
     topic: masteryTestTopic || topic,
     // No regenerate flag - always create new session
   }
   ```

2. **Remove handling of `resumed` flag (lines 656-657):**
   - The backend will never return `resumed: true` anymore
   - Remove any UI logic that checks for this flag

---

### Step 3: Clean Up Idempotency Logic (Keep for Double-Click Protection)

**File:** `supabase/functions/submit-mastery-answer/index.ts`

**No changes needed** - the idempotency logic is still valuable for preventing double-click errors within a single test session. It will just never trigger for "old answers" anymore since each session is fresh.

---

## Alternative: Keep Resume Logic with Better UX

If you want to preserve the "resume" feature (for students who accidentally close the tab mid-test), implement this instead:

### Frontend Changes

**File:** `src/components/dashboard/TutorChat.tsx`

Add a confirmation dialog when resuming:

```typescript
// After receiving data.resumed === true from backend
if (data.resumed) {
  const confirmResume = confirm(
    "You have an unfinished test from earlier. Would you like to:\n\n" +
    "• Resume Previous Test (continue where you left off)\n" +
    "• Start Fresh Test (abandon previous and start new)\n\n" +
    "Click OK to Resume, Cancel to Start Fresh"
  );
  
  if (!confirmResume) {
    // Retry with regenerate: true
    const { data: freshData } = await supabase.functions.invoke('generate-mastery-test', {
      body: {
        subject: normalizedSubject,
        topic: masteryTestTopic || topic,
        regenerate: true, // Force new session
      }
    });
    // Use freshData instead
  }
}
```

### Backend Changes

**File:** `supabase/functions/generate-mastery-test/index.ts`

Change the session check to only resume if session is very recent (< 1 hour old):

```typescript
const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

const { data: existingSession } = await supabase
  .from('mastery_test_sessions')
  .select('id, questions_data, total_questions, status, created_at')
  .eq('student_id', user.id)
  .eq('subject', subject)
  .eq('topic', topic)
  .eq('status', 'in_progress')
  .gt('created_at', oneHourAgo) // Only resume very recent sessions
  .order('created_at', { ascending: false })
  .limit(1)
  .maybeSingle();
```

---

## Recommended Implementation

**Go with Option A (Always Fresh)** for the following reasons:

1. **Simpler UX:** Students expect "Take Test" to mean "new test"
2. **Predictable behavior:** No confusion about resumed vs new
3. **Better for assessment:** Each attempt should be independent
4. **Easier to implement:** Just remove the resume logic

The AI token cost is acceptable since:
- Mastery tests are only 5 questions
- Students don't take them constantly
- The cost of user confusion is higher than the token cost

---

## Files to Modify

| File | Changes |
|------|---------|
| `supabase/functions/generate-mastery-test/index.ts` | Remove session resumption logic (lines 130-155), add session abandonment before creating new |
| `src/components/dashboard/TutorChat.tsx` | Remove `regenerate: false` flag, remove `resumed` handling |

---

## Testing Checklist

After implementation:

1. ✅ Take a mastery test, answer 2 questions, close chat
2. ✅ Reopen and click "Take Mastery Test" again
3. ✅ Verify you get NEW questions (not the old ones)
4. ✅ Submit answer - should work without "already submitted" error
5. ✅ Complete test - verify scoring works correctly
6. ✅ Check database - old session should be marked `abandoned`
7. ✅ Check database - new session should have different ID

---

## Expected Behavior After Fix

**Before:**
```
Student clicks "Take Test" → Gets old session → Sees old answers → Confusion
```

**After:**
```
Student clicks "Take Test" → Gets brand new session → Fresh questions → Success
```

---

## Security Note

The current idempotency logic (returning existing answer for duplicate question_id in same session) is **still valuable** for:
- Preventing double-click submission bugs
- Protecting against network retry issues
- Ensuring data consistency within a single test session

We're NOT removing this - we're just ensuring each test attempt gets a fresh session ID.
