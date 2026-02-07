
# Platform Demo Readiness Analysis -- Critical Issues Found

## Executive Summary

After thorough analysis of the codebase and live database, I found **3 critical bugs** and **2 moderate issues** that must be fixed before any school/tuition demo. The teaching system and Learning DNA work correctly. The Parent Dashboard has a **show-stopping bug** where parents see the Student Dashboard instead of their own.

---

## CRITICAL BUG #1: Parents See Student Dashboard (Not Parent Dashboard)

**Severity**: Show-stopper for demo
**File**: `src/pages/Dashboard.tsx` (lines 74-87)

**The Problem**: When loading a user's profile, the code fetches roles from `user_roles` table but then unconditionally overrides the role:

```
role: hasAdminRole ? 'admin' : hasReviewerRole ? 'reviewer' : 'student'
```

This overwrites `role: 'parent'` (from the profiles table) with `'student'`. Since the condition at line 242 checks `profile?.role === 'student'`, parent users are routed to `DashboardLayout` (the student sidebar dashboard) instead of `ParentDashboard`.

**Verified with real data**: All 4 parent accounts (Ashish, parent, Pooja, Bitboy) have `role: 'parent'` in both `profiles` and `user_roles` tables, but the frontend code ignores it.

**Fix**: Update the role resolution logic to preserve the 'parent' role:

```typescript
const hasAdminRole = roleData?.some(r => r.role === 'admin');
const hasReviewerRole = roleData?.some(r => r.role === 'reviewer');
const hasParentRole = roleData?.some(r => r.role === 'parent') || data.role === 'parent';

const profileWithRole = {
  ...data,
  role: hasAdminRole ? 'admin' : hasReviewerRole ? 'reviewer' : hasParentRole ? 'parent' : 'student',
  allRoles: roleData?.map(r => r.role) || ['student']
};
```

Then update the routing condition at line 242:

```typescript
if (profile?.role === 'student' && profile?.account_type !== 'demo') {
```

This already works because with the fix, parent users will have `role: 'parent'` and fall through to the else block at line 276 which correctly renders `ParentDashboard`.

---

## CRITICAL BUG #2: `student_progress` Table Not Populated for Most Days

**Severity**: High -- Parent "Weekly Progress" section shows empty/incomplete data
**Impact**: Parent Dashboard's "Weekly Progress" card and Daily Email Reports show no data

**The Problem**: The `student_progress` table is only populated when `track-student-activity` edge function is called. This function is called from:
1. `TutorChat.tsx` -- only after a tutor response (not for every question)
2. `useSessionTimer.ts` -- periodic time syncs during active sessions

**Real data evidence**: Student `8fd7f63a` has questions on 7 different days (Jan 28 - Feb 6) but `student_progress` only has 1 row (Feb 6). The parent sees "No progress data yet" for 6 out of 7 active days.

**Fix**: The Parent Dashboard should NOT rely on `student_progress` for the "Weekly Progress" section. Instead, it should calculate daily stats directly from the `questions` and `teaching_sessions` tables (same approach used by ProgressAnalytics and LearningStreaks, which already work correctly).

**Changes in `src/components/dashboard/ParentDashboard.tsx`**:
Replace the `student_progress` query in `loadStudentData` with on-the-fly aggregation:

```typescript
// Instead of querying student_progress, aggregate from questions table
const sevenDaysAgo = new Date();
sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

const { data: questionsData } = await supabase
  .from('questions')
  .select('created_at, hints_used, subject')
  .eq('student_id', studentId)
  .gte('created_at', sevenDaysAgo.toISOString())
  .order('created_at', { ascending: false });

// Aggregate by date
const dailyMap = new Map();
questionsData?.forEach(q => {
  const date = q.created_at.split('T')[0];
  if (!dailyMap.has(date)) {
    dailyMap.set(date, { date, questions_asked: 0, hints_used: 0, subjects: new Map() });
  }
  const day = dailyMap.get(date);
  day.questions_asked++;
  day.hints_used += q.hints_used || 0;
  // Track subjects
  const subj = day.subjects.get(q.subject) || { name: q.subject, questions_asked: 0 };
  subj.questions_asked++;
  day.subjects.set(q.subject, subj);
});

// Get time from teaching_sessions
const { data: sessionsData } = await supabase
  .from('teaching_sessions')
  .select('created_at, last_interaction_at')
  .eq('student_id', studentId)
  .gte('created_at', sevenDaysAgo.toISOString());

// Add time to daily map
sessionsData?.forEach(s => {
  const date = s.created_at.split('T')[0];
  if (dailyMap.has(date)) {
    const minutes = s.last_interaction_at 
      ? Math.min(Math.round((new Date(s.last_interaction_at).getTime() - new Date(s.created_at).getTime()) / 60000), 120)
      : 5;
    dailyMap.get(date).time_spent_minutes = (dailyMap.get(date).time_spent_minutes || 0) + minutes;
  }
});

// Convert to array with proper format
const progressArray = Array.from(dailyMap.values()).map(day => ({
  id: day.date,
  date: day.date,
  questions_asked: day.questions_asked,
  hints_used: day.hints_used,
  time_spent_minutes: day.time_spent_minutes || 0,
  subjects: Array.from(day.subjects.values())
}));

setProgress(progressArray);
```

Also update the realtime subscription to listen on `questions` table changes (already partially done) and refresh data when new questions arrive (already done at line 66).

---

## CRITICAL BUG #3: Daily Email Report Uses Empty `student_progress` Data

**Severity**: High -- Email reports show "0 questions, 0 minutes" even on active days
**File**: `supabase/functions/send-daily-parent-report/index.ts`

**The Problem**: The report reads from `student_progress` table (line 43-46) which, as shown above, is often empty. The email then displays `progress?.questions_asked || 0` which is 0 for most days.

**Fix**: Update the edge function to calculate daily stats from `questions` and `teaching_sessions` tables directly, similar to the frontend fix above. The function already queries `questions` (line 48-52) but uses it only for the "Recent Questions" section, not for the summary stats.

```typescript
// Replace progress-based stats with calculated stats
const questionsAsked = questions?.length || 0;
const hintsUsed = questions?.reduce((sum, q) => sum + (q.hints_used || 0), 0) || 0;

// Calculate time from sessions
const { data: todaySessions } = await supabase
  .from('teaching_sessions')
  .select('created_at, last_interaction_at')
  .eq('student_id', studentId)
  .gte('created_at', `${today}T00:00:00`);

const timeSpentMinutes = todaySessions?.reduce((sum, s) => {
  if (s.last_interaction_at) {
    const minutes = Math.round((new Date(s.last_interaction_at).getTime() - new Date(s.created_at).getTime()) / 60000);
    return sum + Math.min(minutes, 120);
  }
  return sum + 5;
}, 0) || 0;
```

Then use `questionsAsked`, `hintsUsed`, and `timeSpentMinutes` in both the HTML email body and the template data.

---

## MODERATE ISSUE #1: Realtime Subscription Cleanup Missing

**File**: `src/components/dashboard/ParentDashboard.tsx` (lines 43-139)

**The Problem**: `setupRealtimeSubscription` returns a cleanup function, but the `useEffect` at line 36 doesn't capture or use the return value. This means channel subscriptions are never cleaned up when changing selected student or unmounting.

**Fix**:

```typescript
useEffect(() => {
  if (selectedStudent) {
    loadStudentData(selectedStudent.id);
    const cleanup = setupRealtimeSubscription(selectedStudent.id);
    return cleanup;
  }
}, [selectedStudent]);
```

---

## MODERATE ISSUE #2: Parent "Link Student" Form Always Shown Below Students

**File**: `src/components/dashboard/ParentDashboard.tsx` (lines 333-358)

**Current behavior**: The "Link Child Account" form is only shown when `students.length === 0`. Once a parent has linked one child, there's no way to add more children.

**Fix**: Add an "Add Another Child" button in the students list card that toggles a link form.

---

## What's Working Well (No Changes Needed)

| Feature | Status | Evidence |
|---------|--------|----------|
| Teaching (TutorChat) | Working | Socratic protocol, auto-teach, mastery tests, reteaching flow all functional |
| Mastery Test System | Working | Anti-cheat, 70% threshold, server-side atomic updates |
| Learning DNA | Working | 127 patterns, session tracking, 6 categories, adaptations |
| DNA Dashboard (Student) | Working | Shows top 5 patterns, categories, teaching adaptations |
| Student Analytics (Overview, Streaks) | Working | Reads directly from `questions` table, not `student_progress` |
| Textbook Mastery Flow | Working | Chapter/topic unlocking, sequential progression |
| EduCoins System | Working | Streak bonuses, mastery rewards |
| Parent-Student Linking | Working | Edge function for secure lookup, RLS policies correct |
| Parent Learning Insights | Working | Reads from `topic_mastery`, `mastery_test_sessions`, `learning_velocity` |
| Admin Dashboard | Working | Engagement, revenue, system health with date range filters |

---

## Implementation Order

1. **Fix Parent Role Detection** (Critical #1) -- 5 minutes, immediate impact
2. **Fix Parent Weekly Progress** (Critical #2) -- 15 minutes, makes parent dashboard useful
3. **Fix Daily Email Stats** (Critical #3) -- 10 minutes, ensures email accuracy
4. **Fix Realtime Cleanup** (Moderate #1) -- 2 minutes, prevents memory leaks
5. **Add "Link Another Child" button** (Moderate #2) -- 5 minutes, improves UX
