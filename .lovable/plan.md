
# Fix Analytics Data Accuracy - Complete Implementation Plan

## Executive Summary

After extensive investigation of the codebase and database, I've identified **critical data tracking issues** that cause the Analytics section to display incorrect/inflated numbers. The data IS coming from the database (not fake/mock), but the tracking mechanisms have serious bugs that cause incorrect data to be recorded.

---

## Root Cause Analysis

### Issue #1: Questions Count is Massively Inflated

| Metric | Database Shows | Actual Reality |
|--------|----------------|----------------|
| Feb 3rd questions_asked | 594 | 7 user messages (14 total messages) |
| Feb 2nd questions_asked | 89 | 2 user messages (5 total messages) |
| Feb 4th questions_asked | 48 | 2 user messages (5 total messages) |

**Root Cause:** The `track-student-activity` edge function is called from **TWO places** that double-count:

1. **useSessionTimer.ts (line 108)** - Calls `track-student-activity` every 30 seconds to sync time, but **also increments questions_asked by +1 on every sync**
2. **TutorChat.tsx (line 533)** - Calls `liveProgress.incrementQuestions()` on every message sent

Additionally, the timer sync happens repeatedly (every 30 seconds), causing the question count to balloon.

**Evidence from code:**
```typescript
// useSessionTimer.ts - Called every 30 seconds!
await supabase.functions.invoke('track-student-activity', {
  body: {
    question_id: sessionId,
    subject: subject,
    hints_used: 0,  // Always 0
    time_spent_minutes: minutesSinceLastSync,  // This is correct
    concepts: []
  }
});
```

The edge function then does:
```typescript
// track-student-activity/index.ts line 81
questions_asked: (existingProgress?.questions_asked || 0) + 1,  // BUG: +1 on every call!
```

So every 30-second timer sync incorrectly adds +1 to questions_asked.

---

### Issue #2: Time Tracking Shows 0 Minutes

| Date | time_spent_minutes in DB | Expected (from session duration) |
|------|--------------------------|----------------------------------|
| Feb 4 | 0 | ~5 minutes |
| Feb 3 | 0 | ~10+ minutes |
| Feb 2 | 0 | ~5 minutes |
| Feb 1 | 0 | ~3 minutes |

**Root Cause:** The timer sync sends `time_spent_minutes: minutesSinceLastSync` but the calculation `Math.round((now.getTime() - lastSyncTime.current.getTime()) / 60000)` often returns 0 because:
- Sync happens every 30 seconds
- 30 seconds / 60000ms = 0.5 minutes → rounds to 0 or 1
- Early return on line 95: `if (minutesSinceLastSync === 0 && !isFinalSync) return;`

---

### Issue #3: Hints Usage Always Shows 0

| Metric | Database Value | Expected |
|--------|----------------|----------|
| hints_used | 0 | Should track hints from tutor |

**Root Cause:** The timer sync hardcodes `hints_used: 0`:
```typescript
// useSessionTimer.ts line 113
hints_used: 0,  // HARDCODED - never tracks actual hints!
```

And TutorChat's `liveProgress.incrementHints()` is never called anywhere in the codebase.

---

### Issue #4: Subject Names Are Wrong

| In Database | Should Be |
|-------------|-----------|
| `tutor-math` | `Mathematics` |
| `tutor-science` | `Science` |

**Root Cause:** The timer passes `tutorType` directly as subject:
```typescript
// useSessionTimer.ts
subject: subject,  // This is tutorType like "tutor-math"
```

But the teaching_sessions table uses proper names like "Mathematics", "Science".

---

## Solution Overview

```text
+-------------------+     +---------------------------+     +---------------------+
|   TutorChat.tsx   | --> | track-student-activity    | --> | student_progress    |
| (user sends msg)  |     | edge function             |     | table               |
+-------------------+     +---------------------------+     +---------------------+
        |                           ^                               |
        |                           |                               |
        v                           |                               v
+-------------------+     +---------------------------+     +---------------------+
| useSessionTimer   | --> | REMOVE question tracking  |     | Correct data        |
| (30s time sync)   |     | Only sync time/hints      |     | displayed in UI     |
+-------------------+     +---------------------------+     +---------------------+
```

---

## Implementation Plan

### Phase 1: Fix track-student-activity Edge Function

**File: `supabase/functions/track-student-activity/index.ts`**

**Changes:**
1. Add a new parameter `is_time_sync` to distinguish between question events and time sync events
2. Only increment `questions_asked` when `is_time_sync === false`
3. Always add time regardless of sync type

```typescript
const { 
  question_id, 
  subject, 
  hints_used = 0, 
  time_spent_minutes = 0, 
  topic = null, 
  concepts = [],
  is_time_sync = false  // NEW: Distinguish time syncs from question events
} = await req.json();

// ... existing code ...

// Only increment questions on actual question events, NOT time syncs
const questionIncrement = is_time_sync ? 0 : 1;

// Use upsert to handle race conditions (atomic operation)
const { error: upsertError } = await supabase
  .from('student_progress')
  .upsert({
    student_id: user.id,
    date: today,
    questions_asked: (existingProgress?.questions_asked || 0) + questionIncrement,
    hints_used: (existingProgress?.hints_used || 0) + hints_used,
    time_spent_minutes: (existingProgress?.time_spent_minutes || 0) + time_spent_minutes,
    subjects: updatedSubjects
  }, {
    onConflict: 'student_id,date',
    ignoreDuplicates: false
  });
```

Also update the subject tracking inside:
```typescript
if (subjectIndex >= 0) {
  // Only increment on actual questions, not time syncs
  if (!is_time_sync) {
    updatedSubjects[subjectIndex].questions_asked = 
      (updatedSubjects[subjectIndex].questions_asked || 0) + 1;
  }
  // Always track time and hints
  updatedSubjects[subjectIndex].hints_used = 
    (updatedSubjects[subjectIndex].hints_used || 0) + hints_used;
  updatedSubjects[subjectIndex].time_spent_minutes = 
    (updatedSubjects[subjectIndex].time_spent_minutes || 0) + time_spent_minutes;
  // ... rest of topic/concepts logic
}
```

---

### Phase 2: Fix useSessionTimer Hook

**File: `src/hooks/useSessionTimer.ts`**

**Changes:**
1. Pass `is_time_sync: true` when syncing time
2. Fix subject name mapping (tutorType → proper subject name)
3. Track hints used from session

```typescript
// Add subject name mapping at top of file
const mapTutorTypeToSubject = (tutorType: string): string => {
  const cleanName = tutorType.replace('tutor-', '').replace(/-/g, ' ');
  // Capitalize first letter of each word
  return cleanName.split(' ').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

// In syncToDatabase function:
await supabase.functions.invoke('track-student-activity', {
  body: {
    question_id: sessionId,
    subject: mapTutorTypeToSubject(subject),  // FIX: Proper subject name
    topic: topic,
    hints_used: 0,
    time_spent_minutes: minutesSinceLastSync,
    concepts: [],
    is_time_sync: true  // NEW: Flag this as time sync, not question
  }
});
```

---

### Phase 3: Fix TutorChat Question Tracking

**File: `src/components/dashboard/TutorChat.tsx`**

**Changes:**
1. Track actual questions (user messages only, not auto-teaching)
2. Track hints when user requests them
3. Properly call `track-student-activity` for question events

```typescript
// After successful tutor response (around line 533)
// Update live progress
liveProgress.incrementQuestions();

// Track actual question in database (not a time sync)
await supabase.functions.invoke('track-student-activity', {
  body: {
    question_id: questionId,
    subject: mapTutorTypeToSubject(tutorType),
    topic: topic,
    hints_used: 0,  // Will be tracked separately
    time_spent_minutes: 0,  // Time tracked by timer
    concepts: [],
    is_time_sync: false  // This IS a real question
  }
});
```

**For hint tracking**, search for hint-related messages and increment:
```typescript
// When user requests a hint (check for hint keywords)
const isHintRequest = lowerMessage.includes('hint') || 
                      lowerMessage.includes('help me') ||
                      lowerMessage.includes('give me a clue');
if (isHintRequest) {
  liveProgress.incrementHints();
}
```

---

### Phase 4: Fix ProgressAnalytics Display

**File: `src/components/dashboard/ProgressAnalytics.tsx`**

**Changes:**
1. Display subject names properly (strip "tutor-" prefix if still present)
2. Add data validation to handle edge cases
3. Show accurate metrics

```typescript
// In Subject Breakdown section
{subjectProgress.map((subject) => {
  // Clean up subject name for display
  const displayName = subject.subject.replace('tutor-', '')
    .split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  
  return (
    <div key={subject.subject} className="...">
      <h4 className="font-semibold leading-tight m-0">{displayName}</h4>
      {/* ... rest of card ... */}
    </div>
  );
})}
```

---

### Phase 5: One-Time Data Cleanup (Optional - Discuss with User)

The existing data in `student_progress` is inflated and inaccurate. Options:

**Option A: Reset the data**
- Delete all `student_progress` records
- Start fresh with correct tracking
- Pros: Clean slate, accurate going forward
- Cons: Loses historical data

**Option B: Recalculate from teaching_sessions**
- Write a migration to recalculate `questions_asked` based on actual message counts
- Count user messages from `teaching_sessions.messages` array
- Pros: Preserves accurate historical data
- Cons: More complex, one-time effort

**Option C: Leave historical data, fix going forward**
- Only fix the tracking code
- New data will be accurate
- Historical data remains inflated
- Pros: Simplest approach
- Cons: Past data still wrong

---

## Files to Modify

| File | Changes |
|------|---------|
| `supabase/functions/track-student-activity/index.ts` | Add `is_time_sync` parameter, conditional question increment |
| `src/hooks/useSessionTimer.ts` | Pass `is_time_sync: true`, fix subject name mapping |
| `src/components/dashboard/TutorChat.tsx` | Add proper question tracking call with `is_time_sync: false` |
| `src/components/dashboard/ProgressAnalytics.tsx` | Clean subject name display |

---

## Data Flow After Fix

```text
User sends message in TutorChat
        │
        ▼
TutorChat calls track-student-activity
  with is_time_sync: false
        │
        ▼
Edge function increments questions_asked by 1
        │
        ▼
Timer syncs every 30 seconds
  with is_time_sync: true
        │
        ▼
Edge function adds time_spent_minutes
  but does NOT increment questions_asked
        │
        ▼
student_progress has ACCURATE data:
  - questions_asked = actual user messages
  - time_spent_minutes = real session time
  - hints_used = tracked hint requests
```

---

## Expected Results After Fix

| Metric | Before (Broken) | After (Fixed) |
|--------|-----------------|---------------|
| Feb 3 questions | 594 | ~7 (actual messages) |
| Feb 3 time | 0 min | ~10 min |
| Subject name | "tutor-science" | "Science" |
| Hints tracked | 0 | Actual count |

---

## Testing Plan

1. **Start a new teaching session**
2. **Send 3 messages** to the tutor
3. **Wait 2 minutes** (for timer syncs to occur)
4. **Check database:**
   - `questions_asked` should be 3 (not inflated)
   - `time_spent_minutes` should be ~2
5. **Check Analytics tab:**
   - Displays correct question count
   - Shows proper subject names
   - Time tracking is accurate

---

## Summary

The Analytics section displays **real data** from the database, but the **tracking mechanisms** have critical bugs that inflate question counts and fail to track time properly. This plan fixes:

1. ✅ Over-counting questions (was counting every 30-second sync as a question)
2. ✅ Missing time tracking (rounding and early returns caused 0 minutes)
3. ✅ Wrong subject names (using internal tutorType instead of display names)
4. ✅ Hints not tracked (hardcoded to 0)

After implementation, the Analytics will show **accurate, real-time data** from actual student activity.
