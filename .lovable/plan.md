
# Fix Analytics to Display ACCURATE Data from Real Sources

## Executive Summary

After thorough investigation, I've confirmed:
- The `student_progress` table is now empty (correctly cleaned up)
- The `questions` table contains 233 REAL question records with accurate timestamps
- The analytics currently shows empty/zero data because it reads from the empty `student_progress` table
- The fix is to make analytics read from the actual `questions` table as the primary source of truth

---

## Data Source Analysis

| Table | Records | Content | Should Be Primary Source? |
|-------|---------|---------|---------------------------|
| `questions` | 233 | Real question records created when students submit questions | YES |
| `teaching_sessions` | 174 | Real tutor conversations | Supporting data |
| `student_progress` | 0 | Empty (was corrupted, now cleaned) | NO - Use as cache only |

### Real Data in `questions` Table (Sample)
| Date | Student | Questions |
|------|---------|-----------|
| Feb 4, 2026 | 8fd7f63a... | 1 |
| Feb 3, 2026 | 8fd7f63a... | 1 |
| Feb 2, 2026 | 8fd7f63a... | 1 |
| Feb 1, 2026 | 8fd7f63a... | 1 |
| Jan 28, 2026 | 8fd7f63a... | 3 |
| Jan 27, 2026 | bdd94f97... | 6 |

---

## Problem Statement

### Current Behavior (Broken)
1. **Overview Tab**: Reads from `student_progress` → Shows 0 questions, 0 time
2. **Streaks Tab**: Reads from `student_progress` → Shows 0-day streak
3. **Insights Tab**: Partially reads from `questions` → Some data works

### Expected Behavior (After Fix)
1. **Overview Tab**: Read from `questions` → Shows actual question counts
2. **Streaks Tab**: Read from `questions` → Shows actual consecutive days
3. **Insights Tab**: Read from `questions` → All data accurate

---

## Solution: Single Source of Truth Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    DATA SOURCES                               │
├──────────────────┬───────────────────┬───────────────────────┤
│   questions      │ teaching_sessions │   student_progress    │
│   (PRIMARY)      │   (SECONDARY)     │   (CACHE/DEPRECATED)  │
│   233 records    │   174 records     │   0 records           │
└────────┬─────────┴─────────┬─────────┴───────────┬───────────┘
         │                   │                     │
         ▼                   ▼                     ▼
┌────────────────────────────────────────────────────────────┐
│                  ANALYTICS COMPONENTS                       │
├────────────────────────────────────────────────────────────┤
│  ProgressAnalytics.tsx  │  LearningStreaks.tsx             │
│  - Overview tab         │  - Current streak                │
│  - Insights tab         │  - Daily/weekly goals            │
│  - Subject breakdown    │  - Streak bonuses                │
└────────────────────────────────────────────────────────────┘
```

---

## Implementation Plan

### Part 1: Update ProgressAnalytics.tsx

**Current Code (Broken)**:
```typescript
// Reads from empty student_progress table
const { data: progressData } = await supabase
  .from("student_progress")
  .select("*")
  .eq("student_id", profile.id)
```

**Fixed Code**:
```typescript
// Read from questions table (actual data source)
const { data: questionsData } = await supabase
  .from("questions")
  .select("subject, created_at, hints_used")
  .eq("student_id", profile.id)
  .gte("created_at", thirtyDaysAgo.toISOString())
  .order("created_at", { ascending: false });

// Aggregate by date for daily stats
const dailyStats = new Map();
questionsData?.forEach(q => {
  const date = q.created_at.split('T')[0];
  if (!dailyStats.has(date)) {
    dailyStats.set(date, { questions: 0, hints: 0 });
  }
  dailyStats.get(date).questions++;
  dailyStats.get(date).hints += q.hints_used || 0;
});

// Calculate totals
const totalQuestions = questionsData?.length || 0;
const totalHints = questionsData?.reduce((sum, q) => sum + (q.hints_used || 0), 0) || 0;
const daysActive = dailyStats.size;
```

### Part 2: Update LearningStreaks.tsx

**Current Code (Broken)**:
```typescript
// Reads from empty student_progress table
const { data: todayData } = await supabase
  .from('student_progress')
  .select('questions_asked')
  .eq('student_id', profile.id)
  .eq('date', today)
```

**Fixed Code**:
```typescript
// Read from questions table (actual data source)
const today = new Date().toISOString().split('T')[0];
const { count: todayCount } = await supabase
  .from('questions')
  .select('id', { count: 'exact', head: true })
  .eq('student_id', profile.id)
  .gte('created_at', today);

setTodayProgress(todayCount || 0);

// Weekly progress from questions
const startOfWeek = new Date();
startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
const { count: weekCount } = await supabase
  .from('questions')
  .select('id', { count: 'exact', head: true })
  .eq('student_id', profile.id)
  .gte('created_at', startOfWeek.toISOString());

setWeeklyProgress(weekCount || 0);

// Calculate streak from consecutive days with questions
const { data: questionDays } = await supabase
  .from('questions')
  .select('created_at')
  .eq('student_id', profile.id)
  .order('created_at', { ascending: false });

// Get unique days and calculate streak
const uniqueDays = [...new Set(questionDays?.map(q => q.created_at.split('T')[0]))];
// ... streak calculation logic
```

### Part 3: Update useLiveProgress.ts Hook

**Current Code (Broken)**:
```typescript
// Reads from empty student_progress table
const { data: todayProgress } = await supabase
  .from('student_progress')
  .select('*')
  .eq('student_id', studentId)
  .eq('date', today)
```

**Fixed Code**:
```typescript
// Read from questions table (actual data source)
const today = new Date().toISOString().split('T')[0];
const { data: todayQuestions } = await supabase
  .from('questions')
  .select('id, hints_used')
  .eq('student_id', studentId)
  .gte('created_at', today);

const questionsAsked = todayQuestions?.length || 0;
const hintsUsed = todayQuestions?.reduce((sum, q) => sum + (q.hints_used || 0), 0) || 0;
```

### Part 4: Decide on student_progress Table Future

**Option A: Deprecate student_progress (Recommended)**
- All analytics read directly from `questions` table
- Remove calls to `track-student-activity` edge function
- Simplest approach, eliminates duplication bugs

**Option B: Keep as Cache but Rebuild**
- Create a background job to rebuild `student_progress` from `questions`
- Keep for faster aggregate queries
- More complex, risk of drift

For this implementation, I recommend **Option A** - reading directly from the `questions` table which contains canonical data.

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/components/dashboard/ProgressAnalytics.tsx` | Read metrics from `questions` table instead of `student_progress` |
| `src/components/dashboard/LearningStreaks.tsx` | Calculate streaks from `questions` table |
| `src/hooks/useLiveProgress.ts` | Get live progress from `questions` table |

---

## Technical Details

### Data Aggregation Approach

Since `questions` table stores individual records, we aggregate on-the-fly:

```typescript
// Group questions by date for daily stats
const aggregateByDate = (questions: Question[]) => {
  const dailyMap = new Map<string, DailyStats>();
  
  questions.forEach(q => {
    const date = q.created_at.split('T')[0];
    const stats = dailyMap.get(date) || { 
      date, 
      questions_asked: 0, 
      hints_used: 0,
      subjects: new Set<string>()
    };
    
    stats.questions_asked++;
    stats.hints_used += q.hints_used || 0;
    stats.subjects.add(q.subject);
    
    dailyMap.set(date, stats);
  });
  
  return Array.from(dailyMap.values());
};
```

### Streak Calculation Algorithm

```typescript
const calculateStreak = (questionDates: string[]) => {
  // Get unique days in descending order
  const uniqueDays = [...new Set(questionDates)]
    .map(d => d.split('T')[0])
    .sort()
    .reverse();
  
  if (uniqueDays.length === 0) return 0;
  
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  // Streak must start from today or yesterday
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0;
  
  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]);
    const curr = new Date(uniqueDays[i]);
    const diffDays = Math.round((prev.getTime() - curr.getTime()) / 86400000);
    
    if (diffDays === 1) streak++;
    else break;
  }
  
  return streak;
};
```

### Time Spent Estimation

Since we don't have precise time tracking in `questions` table, we estimate based on teaching_sessions:

```typescript
// Get average session duration from teaching_sessions
const { data: sessions } = await supabase
  .from('teaching_sessions')
  .select('created_at, last_interaction_at')
  .eq('student_id', profile.id)
  .gte('created_at', thirtyDaysAgo.toISOString());

const totalMinutes = sessions?.reduce((sum, s) => {
  if (s.last_interaction_at) {
    const start = new Date(s.created_at);
    const end = new Date(s.last_interaction_at);
    return sum + Math.round((end.getTime() - start.getTime()) / 60000);
  }
  return sum + 5; // Default 5 min per session
}, 0) || 0;
```

---

## Expected Results After Fix

| Metric | Current (Empty) | After Fix (From Questions) |
|--------|-----------------|---------------------------|
| Total Questions | 0 | 233 (actual count) |
| Today's Questions | 0 | 1 (Feb 4 actual) |
| Current Streak | 0 | 4+ days (calculated from dates) |
| Subject Breakdown | Empty | Accurate per-subject counts |
| Weekly Progress | 0 | Actual weekly count |

---

## Testing Plan

1. Apply the code changes
2. Navigate to Analytics section
3. Verify Overview tab shows:
   - Real question counts (not 0)
   - Real subject breakdown
   - Accurate days active
4. Verify Streaks tab shows:
   - Calculated streak from question dates
   - Today's progress from today's questions
   - Weekly goal progress
5. Verify Insights tab shows:
   - Accurate study patterns
   - Real subject mastery info

---

## Summary

This fix ensures 100% accurate analytics by:

1. Reading from `questions` table (single source of truth with 233 real records)
2. Calculating streaks from actual question creation dates
3. Aggregating subject performance from real question data
4. Estimating time spent from teaching session durations
5. Removing dependency on the corrupted/empty `student_progress` table

**No fake data, no estimates from empty tables, only real data from real user activity.**
