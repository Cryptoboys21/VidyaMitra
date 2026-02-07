
# Plan: Comprehensive Parent Dashboard Overhaul

## What's Being Built

A complete redesign of the Parent Dashboard with tabbed navigation, detailed subject-wise breakdowns, mastery test analytics (including cheating/integrity tracking), Learning DNA patterns visualization, and grade predictions -- all pulling from real database tables with existing RLS policies.

## Current State

The Parent Dashboard currently shows:
- A flat list of "Weekly Progress" cards (last 7 days only, no monthly view)
- Recent questions list
- ParentLearningInsights (basic overview cards)
- GradeTrendChart (already works)
- LearningVelocityReport (already works)
- BaselineGradeDisplay (already works)

**What's missing:**
- No daily/weekly/monthly toggle for study data
- No subject-wise time and question breakdown charts
- No mastery test detail view (attempts per topic, integrity/cheating flags, scores per attempt)
- No Learning DNA patterns for parents (exists for students but not exposed to parents)
- Grade predictions exist but are buried without clear parent-friendly presentation
- No proper tabbed navigation -- everything is in a single scroll

## Database Readiness

All required data exists and has parent RLS policies:
- `questions` table: subject, created_at, hints_used (parent SELECT policy exists)
- `teaching_sessions`: subject, topic, time tracking (parent SELECT policy exists)
- `mastery_test_sessions`: score, attempts, `integrity_score`, `integrity_flags` (e.g. `{copy_attempted: 5}`), `is_flagged` (parent SELECT policy exists)
- `student_learning_dna`: 6 pattern categories, top_5_patterns (parent SELECT policy exists)
- `grade_predictions`: predicted_grade, confidence_score, subject (parent SELECT policy exists)
- `topic_mastery`: mastery_status, mastery_score (parent SELECT policy exists)

**No database changes or new RLS policies needed.**

## Implementation

### 1. Create `ParentStudyAnalytics.tsx` (New Component)

Subject-wise study analytics with daily/weekly/monthly toggle.

**Data sources:** `questions` + `teaching_sessions` tables

**Features:**
- Three period tabs: Daily (today), Weekly (7 days), Monthly (30 days)
- Summary cards: Total questions, total study time, subjects studied, hints used
- Subject-wise breakdown table: subject name, questions asked, time spent, hints used
- Bar chart showing daily study time by subject (using Recharts, already installed)
- Study time trend line chart

**Key logic:**
```
// Query questions within selected period
const { data } = await supabase
  .from('questions')
  .select('created_at, hints_used, subject')
  .eq('student_id', studentId)
  .gte('created_at', periodStart.toISOString());

// Group by subject for breakdown
const subjectMap = new Map();
data?.forEach(q => {
  const entry = subjectMap.get(q.subject) || { questions: 0, hints: 0 };
  entry.questions++;
  entry.hints += q.hints_used || 0;
  subjectMap.set(q.subject, entry);
});
```

### 2. Create `ParentMasteryAnalytics.tsx` (New Component)

Detailed mastery test analytics with integrity tracking.

**Data source:** `mastery_test_sessions` table

**Features:**
- Summary: Total tests taken, pass rate, average score, average integrity score
- Subject-wise test breakdown: tests per subject, pass rate per subject, avg score
- Per-topic detail: Number of attempts to pass, scores per attempt, integrity flags
- **Integrity/Cheating section:**
  - Shows integrity score (0-100) per test
  - Lists specific integrity violations from `integrity_flags` JSON (e.g., "Copy attempted: 5 times", "Tab switches detected")
  - Color-coded: green (100), yellow (70-99), red (below 70)
  - Flag count summary: "X tests had integrity concerns out of Y total"
- Accordion/expandable rows per topic showing each attempt with score and integrity

**Key logic:**
```
const { data: tests } = await supabase
  .from('mastery_test_sessions')
  .select('subject, topic, score, status, integrity_score, integrity_flags, is_flagged, correct_answers, total_questions, completed_at')
  .eq('student_id', studentId)
  .eq('status', 'completed')
  .order('completed_at', { ascending: false });

// Group by subject > topic for nested view
// Count attempts per topic, identify weak subjects
```

### 3. Create `ParentDNAInsights.tsx` (New Component)

Parent-friendly Learning DNA visualization.

**Data source:** `student_learning_dna` table (direct query, no edge function needed -- RLS allows parent access)

**Features:**
- Top 5 learning patterns displayed with confidence bars and plain-English explanations
- 6-category radar chart (cognitive, error mastery, behavioral, affective, meta-cognitive, performance) showing average confidence per category
- Pattern interpretation in parent-friendly language (e.g., "fast_pacing" displayed as "Prefers Fast-Paced Learning", "careless_calc" as "Tends to make calculation errors")
- Activity summary: total interactions, sessions, study minutes from DNA record

**Pattern name mapping** (reuse from LearningDNADashboard patterns):
```
const PATTERN_LABELS = {
  fast_pacing: 'Prefers Fast-Paced Learning',
  visual_diagram: 'Visual/Diagram Learner',
  careless_calc: 'Prone to Calculation Errors',
  underconfidence: 'Tends to Underestimate Abilities',
  evening_peak: 'Most Productive in Evening',
  // ... etc
};
```

### 4. Create `ParentGradePredictions.tsx` (New Component)

Clear grade prediction display per subject.

**Data source:** `grade_predictions` table

**Features:**
- Card per subject showing: baseline grade, predicted grade, predicted improvement, confidence score
- Color coding: green for improvement, red for decline
- Simple progress bars showing baseline vs predicted
- "Based on X interactions" context from `based_on_metrics` JSON

### 5. Refactor `ParentDashboard.tsx`

Replace the current flat scroll layout with a tabbed navigation system.

**New tab structure:**
1. **Overview** -- Summary cards (total study time, questions, test pass rate, top pattern) + recent activity notifications
2. **Study Activity** -- ParentStudyAnalytics component (daily/weekly/monthly)
3. **Mastery Tests** -- ParentMasteryAnalytics component (attempts, scores, integrity)
4. **Learning DNA** -- ParentDNAInsights component (patterns, radar chart)
5. **Grades & Predictions** -- BaselineGradeDisplay + GradeTrendChart + ParentGradePredictions
6. **Settings** -- DailyReportSettings + EmailPreferences (moved from main view)

**Remove from main view:** The current flat "Weekly Progress" cards and "Recent Questions" list (replaced by proper tabbed components).

**Keep:** Student selector, link child form, realtime notifications (shown in Overview tab).

## Files to Create
- `src/components/dashboard/ParentStudyAnalytics.tsx`
- `src/components/dashboard/ParentMasteryAnalytics.tsx`
- `src/components/dashboard/ParentDNAInsights.tsx`
- `src/components/dashboard/ParentGradePredictions.tsx`

## Files to Modify
- `src/components/dashboard/ParentDashboard.tsx` -- Refactor to tabbed layout, integrate new components

## What This Will NOT Do
- Will not fabricate data -- if a student has no mastery tests, it shows "No tests taken yet"
- Will not create fake DNA patterns -- if DNA has 0 interactions, it shows "Not enough data yet"
- Will not invent grade predictions -- if no predictions exist, shows prompt to use the platform more
- All data comes from real tables with verified RLS policies for parent access
