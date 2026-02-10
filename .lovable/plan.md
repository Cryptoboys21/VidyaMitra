
# Fix AI Learning Section - Real Data and Working Calibration

## Problems Found

### 1. "Run Calibration" throws Error: Unauthorized (500)
The `calibrate-ai-confidence` edge function uses the logged-in user's auth token (anon key) to query `mastery_question_responses`. But RLS only lets each student see their own rows. The calibration function needs to see ALL students' data to calculate accuracy across the platform -- so it must use the `SUPABASE_SERVICE_ROLE_KEY` instead.

### 2. No INSERT policies on calibration tables
- `ai_confidence_calibration` has only a SELECT policy (public read). There is no INSERT or UPSERT policy, so the function cannot write calibration results.
- `algorithm_metrics` has only a SELECT policy. No INSERT policy, so logging calibration runs fails silently.

### 3. Threshold data is real but stale
The `confidence_thresholds` table has 7 seeded subjects (Math, Physics, Chemistry, UPSC Polity/History/Geography/Economy) with identical default values. This data is real but has never been updated by an actual calibration run because the calibration function always fails.

### 4. Dashboard shows misleading "3 cron jobs running"
This is hardcoded text. No actual cron jobs exist. The dashboard should honestly reflect whether automated calibration is active or not.

### 5. `adjust-confidence-thresholds` also fails
Same auth pattern issue -- it reads from `ai_confidence_calibration` (which is empty because calibration never succeeded) and would also fail on writes due to missing policies.

---

## Fix Plan

### Step 1: Database Migration -- Add missing RLS policies
- Add INSERT policy on `ai_confidence_calibration` for `service_role` (or authenticated admins)
- Add INSERT policy on `algorithm_metrics` for `service_role` (or authenticated users)
- These are system-generated metrics, not user-facing writes, so service_role access is appropriate

### Step 2: Fix `calibrate-ai-confidence` edge function
- Switch from `SUPABASE_ANON_KEY` to `SUPABASE_SERVICE_ROLE_KEY` for database operations
- Keep user auth check (only admins should trigger this) but use service role client for data queries
- This lets the function read ALL mastery responses across all students and write calibration results

### Step 3: Fix `adjust-confidence-thresholds` edge function
- Same fix: use `SUPABASE_SERVICE_ROLE_KEY` for database reads/writes
- Keep admin auth verification

### Step 4: Fix `calculate-sliding-calibration` edge function
- Same pattern: needs service role to read review queue data and write to `calibration_windows`

### Step 5: Update dashboard to show honest status
- Remove hardcoded "3 cron jobs running" and "All Active" status
- Replace with actual status derived from data: show "Manual Only" since no cron jobs are configured
- Show "No calibration data yet" honestly when `ai_confidence_calibration` is empty instead of displaying misleading zeros

### Step 6: Handle empty data gracefully in UI
- When calibration data is empty, show a clear message: "Run calibration to generate data"
- When `reported_confidence_range` is a string (not an object with .min/.max), parse it correctly to prevent `undefined` errors in `calculateCalibrationGap`
- The confidence range is stored as a string like `[0.8, 0.9)` but the UI tries to access `.min` and `.max` properties

---

## What Will NOT Change
- The calibration algorithm logic itself (bucketing, accuracy calculation) stays the same
- Threshold management UI and edit functionality stays the same
- The `confidence_thresholds` seeded data stays (it will be updated once calibration runs successfully)
- All other admin tabs remain untouched

## Technical Summary

| File | Change |
|------|--------|
| Database migration | Add INSERT policies for `ai_confidence_calibration` and `algorithm_metrics` |
| `calibrate-ai-confidence/index.ts` | Use service role key for DB operations |
| `adjust-confidence-thresholds/index.ts` | Use service role key for DB operations |
| `calculate-sliding-calibration/index.ts` | Use service role key for DB operations |
| `CalibrationMonitoringDashboard.tsx` | Fix confidence range parsing, honest automation status, handle empty states |
