
# Admin Panel Data Visibility Fix - Complete Plan

## Problem Diagnosis

The admin panel shows only 1 student and no activity data because of **missing Row Level Security (RLS) policies for the admin role**. The database has:

- 16 students, 4 parents, 182 teaching sessions, 49 mastery tests, 663 DNA events, 127 adaptations, 4 subscriptions
- But the admin user can only see their **own** data because every table's RLS policy restricts SELECT to `auth.uid() = student_id`
- There are **zero admin SELECT policies** on the core tables the dashboard queries

Additionally, the Live Activity Feed uses realtime subscriptions on `profiles` and `teaching_sessions`, but these tables are **not added to the realtime publication** (only `questions`, `hints`, `student_progress`, `mastery_test_sessions`, and `student_grades` are published).

## Root Cause Summary

```text
Admin logs in
  -> Dashboard queries profiles, teaching_sessions, questions, etc.
  -> RLS filters: WHERE student_id = auth.uid()
  -> Admin's UUID only matches their own row
  -> Result: 1 student, 0 sessions, 0 tests, 0 DNA data
```

## Fix Plan (6 Steps)

### Step 1: Add Admin SELECT Policies to All Core Tables

Create RLS policies allowing admin users (verified via `user_roles` table) to read ALL rows from:

1. `profiles` - needed for student counts, signups, live activity
2. `teaching_sessions` - needed for engagement metrics, live activity, session counts
3. `questions` - needed for question counts, activity tracking
4. `mastery_test_sessions` - needed for test metrics, activity feed
5. `subscriptions` - needed for revenue metrics, plan distribution
6. `student_learning_dna` - needed for DNA analytics dashboard
7. `dna_update_events` - needed for DNA recent events
8. `educoin_transactions` - needed for EduCoin activity in feed
9. `expert_profiles` - needed for expert count in health dashboard
10. `ai_evaluation_review_queue` - needed for pending review count
11. `payments` - needed for revenue metrics

Each policy will follow this pattern:
```sql
CREATE POLICY "Admins can view all [table]"
  ON public.[table]
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'admin'
    )
  );
```

### Step 2: Enable Realtime for Live Activity Feed Tables

Add `profiles` and `teaching_sessions` to the realtime publication so the live activity feed receives INSERT/UPDATE events:

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.teaching_sessions;
```

### Step 3: Fix DNA Analytics Dashboard Error Handling

The DNA Analytics dashboard throws errors when pattern data has unexpected shapes. Changes:

- Add null/undefined checks before accessing pattern JSONB fields
- Handle cases where `cognitive_patterns`, `behavioral_patterns`, etc. are null (not just empty objects)
- Add try-catch around individual profile processing so one bad profile doesn't break the entire dashboard

### Step 4: Fix SystemHealthDashboard Teaching Session Queries

The `teaching_sessions` table column is `started_at` but `created_at` is also used in some filters. Ensure all queries use the correct column names. Also verify that the `session_duration_minutes` field is properly populated via the database trigger.

### Step 5: Add Admin SELECT Policy for Additional Tables

Check and add admin policies for any other tables queried by the admin tabs:
- `answer_validation_metrics` (Metrics tab)
- `student_progress` (if queried)
- `educoin_wallets` (if queried in revenue)
- `learning_paths` (if queried)

### Step 6: Verify and Test

After applying all RLS policies:
- Verify admin can see all 16 students in the Health dashboard
- Verify engagement metrics show real session data (182 sessions)
- Verify live activity feed shows recent signups and sessions
- Verify DNA analytics loads all 6 DNA profiles with 663 events
- Verify revenue tab shows 4 subscriptions

## Technical Details

### Tables Requiring New Admin Policies (11 tables)

| Table | Current Access | Fix |
|-------|---------------|-----|
| profiles | Own + linked parents/students | Add admin SELECT |
| teaching_sessions | Own + parent's students | Add admin SELECT |
| questions | Own + parent's students | Add admin SELECT |
| mastery_test_sessions | Own + parent's students | Add admin SELECT |
| subscriptions | Own only | Add admin SELECT |
| student_learning_dna | Own + parent's students | Add admin SELECT |
| dna_update_events | Own + service role | Add admin SELECT |
| educoin_transactions | Own + service role | Add admin SELECT |
| expert_profiles | Own only | Add admin SELECT |
| ai_evaluation_review_queue | Assigned experts | Add admin SELECT |
| payments | Own + parent's students | Add admin SELECT |

### Files to Modify

1. **Database migration** - Add 11 admin RLS policies + 2 realtime publications
2. `src/components/dashboard/DNAAnalyticsDashboard.tsx` - Add null safety for pattern fields
3. `src/components/dashboard/AdminLiveActivityFeed.tsx` - No code changes needed (realtime fix is DB-side)

### Security Consideration

All new policies are **read-only (SELECT)** and restricted to users with `role = 'admin'` in the `user_roles` table. Currently only 1 user has admin role (user_id: `58781eda-...`). This does not expose any data to non-admin users.
