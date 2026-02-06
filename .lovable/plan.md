
# Fix: Mastery Progress Not Updating for Science

## Root Cause (100% Confirmed from Live Logs and Database)

Two bugs are causing the failure:

### Bug 1: Server-side fallback query fails silently

The fallback query uses `.maybeSingle()` to find the topic in `chapter_topic_progress`. But the same topic name "Gravitation" exists in TWO different chapters:

```text
chapter_index: 0, topic_index: 0, topic_name: 'Gravitation' (status: in_progress)
chapter_index: 1, topic_index: 0, topic_name: 'Gravitation' (status: unlocked)
```

When `maybeSingle()` finds multiple rows, it returns an error and `progressMatch` becomes null. The log proves this:

```
[submit-mastery-answer] No matching chapter_topic_progress found for topic="Gravitation"
```

### Bug 2: Frontend sends null textbook context

Despite the props looking correct in code, the edge function logs show:

```
textbookId=null, chapter=null, topic=null
```

This triggers the fallback (which then fails due to Bug 1).

---

## Fix Plan

### Step 1: Fix the server-side fallback query (Edge Function)

Change the fallback query from `.maybeSingle()` to `.eq('mastery_status', 'in_progress').limit(1)` so it picks the correct topic -- the one actively being studied. If no `in_progress` match, also check for `unlocked` status as a secondary fallback.

### Step 2: Add frontend defensive logging

Add a `console.warn` in `TopicTutorPage.tsx` if `studentTextbookId` is falsy when passing to the mastery test, so we can catch this in the browser console for future debugging.

### Step 3: Store textbook context in mastery_test_sessions

Store `studentTextbookId`, `chapterIndex`, and `topicIndex` in the `mastery_test_sessions` row when the test is created (via `generate-mastery-test`). This way the `submit-mastery-answer` function can read them directly from the session instead of relying on props or a topic-name lookup.

---

## Technical Details

### File: `supabase/functions/submit-mastery-answer/index.ts`

Replace the fallback query (lines 391-397):

```typescript
// OLD (broken with duplicate topic names):
const { data: progressMatch } = await supabase
  .from('chapter_topic_progress')
  .select('student_textbook_id, chapter_index, topic_index')
  .eq('student_id', user.id)
  .eq('topic_name', testSession.topic)
  .in('student_textbook_id', textbookIds)
  .maybeSingle();

// NEW (handles duplicates by filtering to active topic):
const { data: progressMatches } = await supabase
  .from('chapter_topic_progress')
  .select('student_textbook_id, chapter_index, topic_index, mastery_status')
  .eq('student_id', user.id)
  .eq('topic_name', testSession.topic)
  .in('student_textbook_id', textbookIds)
  .in('mastery_status', ['in_progress', 'unlocked'])
  .order('mastery_status', { ascending: true })  // in_progress comes first
  .limit(1);

const progressMatch = progressMatches?.[0] || null;
```

Also add a secondary fallback: if the `mastery_test_sessions` row has stored textbook context, use that first before doing the topic-name lookup.

### File: `supabase/functions/generate-mastery-test/index.ts`

When creating the mastery test session, store the textbook context so `submit-mastery-answer` can read it later:

```typescript
// Store textbook context in session metadata
const sessionInsert = {
  ...existingFields,
  student_textbook_id: studentTextbookId || null,
  chapter_index: chapterIndex ?? null,
  topic_index: topicIndex ?? null,
};
```

This requires a database migration to add three columns to `mastery_test_sessions`.

### Database Migration

Add columns to `mastery_test_sessions` for storing textbook context:

```sql
ALTER TABLE mastery_test_sessions
  ADD COLUMN IF NOT EXISTS student_textbook_id uuid REFERENCES student_textbooks(id),
  ADD COLUMN IF NOT EXISTS chapter_index integer,
  ADD COLUMN IF NOT EXISTS topic_index integer;
```

### File: `src/components/dashboard/TopicTutorPage.tsx`

Add a defensive console.warn to detect when props are missing at runtime, and pass textbook context when calling `generate-mastery-test`.

---

## Files to Modify

| File | Change |
|------|--------|
| Database migration | Add `student_textbook_id`, `chapter_index`, `topic_index` columns to `mastery_test_sessions` |
| `supabase/functions/submit-mastery-answer/index.ts` | Fix fallback query to handle duplicate topic names; read textbook context from session first |
| `supabase/functions/generate-mastery-test/index.ts` | Store textbook context in the session when creating it |
| `src/components/dashboard/TopicTutorPage.tsx` | Pass textbook context to `generate-mastery-test`; add defensive logging |

## Why This Will Work

1. The textbook context is stored in `mastery_test_sessions` at test creation time (when the props ARE available)
2. At answer submission, the edge function reads context from the session -- no reliance on frontend props
3. The topic-name lookup fallback handles duplicate names by filtering for `in_progress` status
4. Three layers of redundancy: frontend props, session-stored context, topic-name lookup
