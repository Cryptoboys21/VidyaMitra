
# Fix Mastery Test Completion - Root Cause Analysis and Complete Solution

## Executive Summary

After deep investigation, I identified the **exact root cause** of why topics stay "in_progress" and why the next topic doesn't unlock after passing a mastery test:

| Table | Update Status | Evidence |
|-------|---------------|----------|
| `topic_mastery` | ✅ CORRECTLY updated | Shows `mastery_status: mastered`, `mastery_score: 80.00` |
| `chapter_topic_progress` | ❌ NOT updated | Still shows `mastery_status: in_progress`, `mastery_score: 0`, `attempts: 0` |

**Root Cause**: The `handleMasteryTestComplete` function in `TopicTutorPage.tsx` is **not successfully updating** the `chapter_topic_progress` table. This is because the `onComplete` callback from `MasteryTestInterface` is being called, but the code execution path isn't reaching the database update for Science subjects, likely due to the component unmounting or navigation happening before the async update completes.

---

## Evidence from Database

**Science (Broken):**
```text
chapter_topic_progress:
  topic_name: 'Gravitation'
  mastery_status: 'in_progress'  ← Should be 'mastered'
  mastery_score: 0              ← Should be 80
  attempts: 0                   ← Should be 1+
  updated_at: 10:04:39          ← Before test completion at 10:19:58

topic_mastery (correctly updated):
  topic: 'Gravitation'
  mastery_status: 'mastered'    ✅
  mastery_score: 80.00          ✅
  mastered_at: 10:19:58         ✅
```

**Math (Working):**
```text
chapter_topic_progress:
  topic_name: 'Methods of solving linear equations...'
  mastery_status: 'mastered'    ✅
  mastery_score: 0              (old data, but status correct)
  attempts: 2                   ✅
```

---

## Root Cause: Two Tables, One Updates

The system has **two parallel mastery tracking systems**:

1. **`topic_mastery` table** - Updated by the atomic database function `submit_mastery_answer_atomic`
2. **`chapter_topic_progress` table** - Updated by frontend code in `handleMasteryTestComplete`

The atomic function only updates `topic_mastery` - it has NO knowledge of `chapter_topic_progress`. The frontend code must update `chapter_topic_progress`, but this update is failing silently.

---

## Solution: Create a Unified Server-Side Update

Instead of relying on client-side code to update `chapter_topic_progress`, we should **extend the atomic function** to update BOTH tables in a single transaction. This guarantees consistency.

### Technical Approach

**Option A (Recommended): Extend the Atomic Database Function**

Modify `submit_mastery_answer_atomic` to also update `chapter_topic_progress` when the test is completed.

**Option B: Create an Edge Function for Mastery Sync**

Create a new edge function that syncs `topic_mastery` to `chapter_topic_progress` and is called after test completion.

### Implementation Details

#### Step 1: Extend the Atomic Function

Add parameters to receive `student_textbook_id`, `chapter_index`, and `topic_index`, then update `chapter_topic_progress` in the same transaction:

```sql
-- When test completes and passed:
IF v_is_last AND v_passed THEN
  -- Update chapter_topic_progress
  UPDATE chapter_topic_progress
  SET 
    mastery_status = 'mastered',
    mastery_score = v_final_score,
    attempts = attempts + 1,
    last_attempt_at = NOW(),
    mastered_at = NOW(),
    updated_at = NOW()
  WHERE student_textbook_id = p_student_textbook_id
    AND chapter_index = p_chapter_index
    AND topic_index = p_topic_index;
    
  -- Unlock next topic
  UPDATE chapter_topic_progress
  SET mastery_status = 'unlocked', updated_at = NOW()
  WHERE student_textbook_id = p_student_textbook_id
    AND chapter_index = p_chapter_index
    AND topic_index = p_topic_index + 1
    AND mastery_status = 'locked';
END IF;
```

#### Step 2: Update Edge Function to Pass Context

Modify `submit-mastery-answer/index.ts` to:
1. Accept `studentTextbookId`, `chapterIndex`, and `topicIndex` in the request body
2. Pass these to the atomic function

#### Step 3: Update MasteryTestInterface to Pass Context

Modify `MasteryTestInterface` to receive and pass the textbook context through to the submission.

#### Step 4: Update TopicTutorPage

Modify `handleStartMasteryTest` to pass the textbook context to the test generation.

---

## Files to Modify

| File | Change |
|------|--------|
| Database function `submit_mastery_answer_atomic` | Add parameters and logic to update `chapter_topic_progress` and unlock next topic |
| `supabase/functions/submit-mastery-answer/index.ts` | Accept and pass textbook context to atomic function |
| `supabase/functions/generate-mastery-test/index.ts` | Accept and store textbook context in session |
| `src/components/dashboard/MasteryTestInterface.tsx` | Accept textbook context as props, pass to submit function |
| `src/components/dashboard/TopicTutorPage.tsx` | Pass textbook context when starting mastery test |

---

## Database Migration

```sql
-- Extend the atomic function with textbook context parameters
CREATE OR REPLACE FUNCTION public.submit_mastery_answer_atomic(
  p_test_session_id uuid,
  p_student_id uuid,
  p_question_id text,
  p_question_text text,
  p_student_answer text,
  p_is_correct boolean,
  p_ai_feedback text,
  p_difficulty text,
  -- NEW PARAMETERS
  p_student_textbook_id uuid DEFAULT NULL,
  p_chapter_index integer DEFAULT NULL,
  p_topic_index integer DEFAULT NULL
)
-- Function body with chapter_topic_progress update logic
```

---

## Why This Will Work

1. **Single Transaction**: Both `topic_mastery` and `chapter_topic_progress` are updated in the same database transaction
2. **Guaranteed Consistency**: If one fails, both rollback
3. **Server-Side Logic**: No reliance on client-side JavaScript that can be interrupted
4. **Immediate Unlock**: Next topic is unlocked in the same transaction

---

## Testing Plan

After implementation:

1. Navigate to a Science topic (e.g., Gravitation)
2. Start and complete a mastery test with 70%+ score
3. Verify in database:
   - `chapter_topic_progress.mastery_status` = 'mastered'
   - `chapter_topic_progress.mastery_score` = actual score
   - Next topic's `mastery_status` = 'unlocked'
4. Verify in UI:
   - Topic shows as "Mastered" in chapter view
   - Next topic is accessible
   - Concept Mastery section shows correct status

---

## Summary

The root cause is a **split-brain problem** where two different tables track mastery, but only one gets updated by the server. The solution is to consolidate updates into a single atomic database transaction that updates both tables, ensuring consistency regardless of client behavior.
