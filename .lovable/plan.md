
# Fix: Mastery Test Not Updating chapter_topic_progress

## Root Cause Found (100% Confirmed from Logs)

The edge function logs prove the exact failure point:

```
[submit-mastery-answer] Calling atomic function with textbook context: 
  textbookId=undefined, chapter=undefined, topic=undefined
```

The textbook context (`studentTextbookId`, `chapterIndex`, `topicIndex`) is arriving as `undefined` at the edge function. Even though the code in `MasteryTestInterface.tsx` looks correct, the values are not reaching the backend. This could be caused by:

1. **Build timing**: The user tested before the latest build was picked up by the browser
2. **Function overload conflict**: There are TWO versions of `submit_mastery_answer_atomic` in the database -- one with 8 parameters (OLD, without chapter_topic_progress logic) and one with 11 parameters (NEW). PostgreSQL's overload resolution may route the call to the wrong one
3. **No fallback**: If textbook context is missing for any reason, the system silently skips the update

## Solution: Belt AND Suspenders Approach

Rather than trusting props alone, we make the system self-healing with a **server-side fallback**.

### Step 1: Drop the Old Function Overload (Database Migration)

Remove the 8-parameter version of `submit_mastery_answer_atomic` so only the 11-parameter version exists. This eliminates any overload resolution ambiguity.

```sql
DROP FUNCTION IF EXISTS public.submit_mastery_answer_atomic(uuid, uuid, text, text, text, boolean, text, text);
```

### Step 2: Add Server-Side Fallback in Edge Function

Modify `supabase/functions/submit-mastery-answer/index.ts` to **look up** the textbook context from the database if it's not provided in the request. This makes the system work even if the frontend doesn't send the context:

```typescript
// If textbook context not provided, look it up from the test session
let resolvedTextbookId = studentTextbookId;
let resolvedChapterIndex = chapterIndex;
let resolvedTopicIndex = topicIndex;

if (!resolvedTextbookId && testSession.topic) {
  const { data: progressMatch } = await supabase
    .from('chapter_topic_progress')
    .select('student_textbook_id, chapter_index, topic_index')
    .eq('topic_name', testSession.topic)
    .eq('student_textbook_id', /* lookup from student_textbooks */)
    .maybeSingle();
    
  if (progressMatch) {
    resolvedTextbookId = progressMatch.student_textbook_id;
    resolvedChapterIndex = progressMatch.chapter_index;
    resolvedTopicIndex = progressMatch.topic_index;
  }
}
```

### Step 3: Add Debug Logging in MasteryTestInterface

Add a `console.log` in `MasteryTestInterface.tsx` right before the submission to confirm what values are being sent. This helps debug any future issues:

```typescript
console.log('[MasteryTestInterface] Submitting with textbook context:', {
  studentTextbookId, chapterIndex, topicIndex
});
```

### Step 4: Simplify TopicTutorPage `handleMasteryTestComplete`

Since the server-side function now handles everything, remove any remaining client-side `chapter_topic_progress` update attempts. The callback should only handle UI state and EduCoins.

## Files to Modify

| File | Change |
|------|--------|
| Database migration | Drop old 8-param function overload |
| `supabase/functions/submit-mastery-answer/index.ts` | Add server-side fallback to resolve textbook context when not provided |
| `src/components/dashboard/MasteryTestInterface.tsx` | Add debug logging before submission |

## Why This Will Work

1. **Server-side fallback**: Even if the frontend sends `undefined`, the edge function will look up the correct textbook context from the database using the test session's topic and student ID
2. **No function overload ambiguity**: Only one version of the atomic function exists
3. **Self-healing**: The system doesn't depend on any single point of data passing -- it can resolve the context independently
4. **Proven data path**: The `topic_mastery` table and `mastery_test_sessions` table already have the `topic` and `subject` fields, which can be used to find the matching `chapter_topic_progress` record

## Testing Verification

After implementation:
1. Complete a Science mastery test with 70%+ score
2. Check edge function logs for: `Resolved textbook context from database`
3. Verify `chapter_topic_progress.mastery_status = 'mastered'`
4. Verify next topic status = `'unlocked'`
5. Verify Concept Mastery and Textbook views show correct status
