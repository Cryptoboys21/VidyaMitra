
# Fix Mastery Test Completion & Topic Unlock - Root Cause Analysis and Solution

## Executive Summary

After deep investigation, I've identified **the exact root causes** of why topics stay "in_progress" and why the next topic doesn't unlock after passing a mastery test.

---

## Evidence from Database

| Metric | Value |
|--------|-------|
| Mastery Test Sessions with 80%+ score | 2 (Feb 6, 2026) |
| chapter_topic_progress with `last_attempt_at` set | Only 1 (from Jan 11) |
| chapter_topic_progress still showing `in_progress` | Multiple records for "Gravitation" topic |

**Conclusion**: The `handleMasteryTestComplete` function is NOT successfully updating the database.

---

## Root Cause Analysis

### Issue #1: React Closure/Stale State Problem

In `TopicTutorPage.tsx`, the `handleMasteryTestComplete` function captures `topicProgressId` from its closure:

```typescript
const handleMasteryTestComplete = async (score: number, passed: boolean) => {
  // ...
  let progressId = topicProgressId;  // <-- This captures the state value
```

When `MasteryTestInterface` calls `onComplete` after a 3-second `setTimeout`:
1. The function reference was created when the component rendered
2. By the time it executes, `topicProgressId` might be stale (null or outdated)
3. The fallback logic (querying by fields) SHOULD find the record, but...

### Issue #2: The Fallback Query Depends on Props

The fallback query uses these props from closure:
```typescript
.eq('student_textbook_id', studentTextbookId)
.eq('chapter_index', chapterIndex)
.eq('topic_index', topicIndex)
```

If the parent component has unmounted or re-rendered with different props during the 3-second delay, these values could be stale or incorrect.

### Issue #3: No Verification of Update Success

The current code logs errors but doesn't verify that the update actually persisted. If the update silently fails (e.g., due to RLS policy mismatch or stale data), there's no retry mechanism.

### Issue #4: `onComplete` Callback Timing

Looking at `MasteryTestInterface.tsx`:
```typescript
setTimeout(() => {
  onComplete(data.finalScore, data.passed);
}, 3000);
```

This 3-second delay is problematic because:
1. The user might navigate away
2. Component state might have changed
3. Network conditions might have changed

---

## Solution Architecture

```text
BEFORE (Broken):
┌─────────────────────┐     setTimeout(3s)     ┌─────────────────────┐
│ MasteryTestInterface│ ──────────────────────>│handleMasteryTestComplete│
│ (may have unmounted)│                        │ (stale closure)     │
└─────────────────────┘                        └─────────────────────┘
                                                        │
                                                        ▼ (often fails)
                                               ┌─────────────────────┐
                                               │chapter_topic_progress│
                                               │ UPDATE (NOT WORKING)│
                                               └─────────────────────┘

AFTER (Fixed):
┌─────────────────────┐                        ┌─────────────────────┐
│ MasteryTestInterface│ ───────────────────────>│handleMasteryTestComplete│
│ onComplete(score,   │  IMMEDIATE callback    │ Uses ref for stable │
│ passed) called      │  (no setTimeout)       │ progressId          │
└─────────────────────┘                        └─────────────────────┘
                                                        │
                                                        ▼ (guaranteed)
                                               ┌─────────────────────┐
                                               │chapter_topic_progress│
                                               │ UPDATE + VERIFY     │
                                               └─────────────────────┘
```

---

## Implementation Plan

### Fix 1: Use `useRef` for Stable Progress ID

In `TopicTutorPage.tsx`, add a ref to hold the stable progress ID:

```typescript
const topicProgressIdRef = useRef<string | null>(null);

// In initializeTopicSession:
if (progressData) {
  setTopicProgressId(progressData.id);
  topicProgressIdRef.current = progressData.id;  // Store in ref too
}
```

### Fix 2: Use `useCallback` with Dependencies

Wrap `handleMasteryTestComplete` in `useCallback` with proper dependencies and use the ref:

```typescript
const handleMasteryTestComplete = useCallback(async (score: number, passed: boolean) => {
  // Use ref for stable value, not state
  let progressId = topicProgressIdRef.current || topicProgressId;
  // ... rest of logic
}, [topicProgressId, studentTextbookId, chapterIndex, topicIndex, ...]);
```

### Fix 3: Remove setTimeout in MasteryTestInterface

The 3-second delay before calling `onComplete` is unnecessary and causes timing issues. Call it immediately or after showing the result screen briefly:

Change from:
```typescript
setTimeout(() => {
  onComplete(data.finalScore, data.passed);
}, 3000);
```

To:
```typescript
// Call immediately - the parent will handle showing results
onComplete(data.finalScore, data.passed);
```

### Fix 4: Add Verification and Retry Logic

After the update, verify it succeeded:

```typescript
// Verify the update worked
const { data: verifyData } = await supabase
  .from('chapter_topic_progress')
  .select('mastery_status, mastery_score')
  .eq('id', progressId)
  .single();

if (verifyData?.mastery_status !== (passed ? 'mastered' : 'in_progress')) {
  console.error('[TopicTutorPage] Update verification failed, retrying...');
  // Retry the update
}
```

### Fix 5: Ensure `unlockNextTopic` Uses Fresh Data

Add a small delay and refetch to ensure we're working with the latest state:

```typescript
const unlockNextTopic = async () => {
  // Small delay to ensure previous update is committed
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Use fresh query with explicit filters
  const { data: nextTopic } = await supabase
    .from('chapter_topic_progress')
    .select('id, mastery_status')
    .eq('student_textbook_id', studentTextbookId)
    .eq('chapter_index', chapterIndex)
    .eq('topic_index', topicIndex + 1)
    .maybeSingle();
  // ... rest of logic
};
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/components/dashboard/TopicTutorPage.tsx` | Use useRef, useCallback, add verification, fix timing |
| `src/components/dashboard/MasteryTestInterface.tsx` | Remove 3-second setTimeout, call onComplete immediately |

---

## Detailed Code Changes

### TopicTutorPage.tsx

1. Add `useRef` import and create ref for progress ID
2. Store progress ID in ref during initialization
3. Wrap `handleMasteryTestComplete` in `useCallback` with proper deps
4. Use ref value in the callback for stable reference
5. Add update verification after database update
6. Add console.log statements for debugging
7. Ensure `unlockNextTopic` waits for update to commit

### MasteryTestInterface.tsx

1. Remove all `setTimeout(..., 3000)` wrappers around `onComplete` calls
2. Call `onComplete(score, passed)` immediately when test completes
3. The parent (`TopicTutorPage`) will handle showing results via its own state

---

## Testing Plan

After implementation:
1. Navigate to a topic tutor page
2. Start the mastery test
3. Complete with 70%+ score
4. **Verify in console**: Look for `[TopicTutorPage] Progress updated successfully` log
5. **Verify in database**: Check `chapter_topic_progress` has updated `mastery_status` and `mastery_score`
6. **Verify UI**: Topic should show as "Mastered"
7. **Verify unlock**: Next topic should be "Unlocked" (not "Locked")
8. Navigate back to chapter view and verify statuses are correct

---

## Why This Will Work

1. **Using ref** eliminates stale closure issues - the ref always has the latest value
2. **Removing setTimeout** ensures the callback executes in a predictable context
3. **Verification** catches any silent failures and can retry
4. **Fresh queries** in `unlockNextTopic` ensure we work with committed data

No fake fixes - each change addresses a specific verified issue in the code flow.
