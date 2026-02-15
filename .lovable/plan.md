

# Fix: EduCoins Not Being Awarded -- Root Cause Analysis & Implementation Plan

## Problem Summary

EduCoins are always showing 0 because the frontend code that calls the `award-educoins` backend function is sending **wrong field names**, making every single award request fail silently.

---

## Root Causes Found

### Issue 1: Wrong Field Names in Mastery Test Awards (CRITICAL)

**File:** `src/components/dashboard/MasteryTestInterface.tsx` (3 locations: lines 396-402, 529-535, 592-598)

The code sends:
```text
earnType: 'mastery_test'     --> backend expects: source_type
sourceId: testSessionId      --> backend expects: source_id
```

The backend function reads `source_type` from the request body and gets `undefined`, so it returns error: "source_type is required". Every mastery test award fails silently. This is the **primary reason** students have 0 EduCoins.

### Issue 2: Missing attempt_number in Mastery Test Metadata

Even after fixing field names, the metadata sent doesn't include `attempt_number` which the backend uses to determine coin amounts (100/50/25/10 coins based on attempt). Without it, it defaults to attempt 1, always awarding 100 coins regardless.

### Issue 3: TopicTutorPage Sends Invalid source_type

**File:** `src/components/dashboard/TopicTutorPage.tsx` (line 236)

Sends `source_type: 'topic_mastery'` but the backend only handles: `mastery_test`, `streak`, `module_mastery`, `daily_challenge`. This hits the `default` case and returns error "Unknown source_type: topic_mastery".

### Issue 4: Streak Milestone Logic Too Restrictive

**File:** `src/components/dashboard/LearningStreaks.tsx` (line 138)

The condition `streak >= milestone.days && streak < milestone.days + 1` only triggers on the EXACT day (e.g., streak of exactly 3). A student with a streak of 4 or 5 will never get the 3-day bonus. Should trigger once per milestone using a "highest unclaimed" approach.

---

## Implementation Plan

### Step 1: Fix MasteryTestInterface.tsx -- Correct Field Names (3 locations)

Change all 3 calls from:
```text
earnType: 'mastery_test'  -->  source_type: 'mastery_test'
sourceId: testSessionId   -->  source_id: testSessionId
metadata: { subject, topic, score, totalQuestions }
```
to:
```text
source_type: 'mastery_test'
source_id: testSessionId
metadata: { attempt_number: attemptNumber, topic, score: finalScore }
```

Also need to track `attemptNumber` -- this can be derived from the mastery test session's attempt count, or default to 1 for the first attempt.

### Step 2: Fix TopicTutorPage.tsx -- Use Valid source_type

Change from `source_type: 'topic_mastery'` to `source_type: 'module_mastery'` with proper metadata:
```text
source_type: 'module_mastery'
metadata: { mastery_level: 'topic', name: topicName, average_score: score }
```

### Step 3: Fix LearningStreaks.tsx -- Fix Milestone Condition

Change the condition so each milestone triggers once (the first time the streak reaches that threshold), not only on the exact day. Use localStorage to track which milestones have been awarded for the current streak cycle.

### Step 4: Add Auth Header to All award-educoins Calls

The backend requires an `Authorization` header. Currently, `LearningStreaks.tsx` does NOT pass it, and `MasteryTestInterface.tsx` does NOT pass it either. Supabase client auto-sends the anon key, but the edge function explicitly checks for `Authorization` header. Need to verify and add session tokens to all calls.

---

## Files to Change

| File | Change |
|------|--------|
| `src/components/dashboard/MasteryTestInterface.tsx` | Fix field names at 3 locations, add attempt tracking, add auth header |
| `src/components/dashboard/TopicTutorPage.tsx` | Change `topic_mastery` to `module_mastery` with proper metadata |
| `src/components/dashboard/LearningStreaks.tsx` | Fix streak milestone condition logic |

No backend changes needed -- the `award-educoins` edge function and `award_educoins` database function are correctly implemented. The problem is entirely on the frontend sending wrong data.

