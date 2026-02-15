
# Critical Platform Audit -- Demo-Ready Issues

After thoroughly reviewing the codebase, here are the real, verified issues categorized by severity.

---

## CRITICAL (Will Break During Demo)

### 1. Quota Check Consumes a Question Even When Denied
**File:** `supabase/functions/check-quota/index.ts` (lines 91-96)
**Problem:** The `check-quota` function calls `increment_question_count` RPC which **always increments** the counter first, then returns whether it was allowed. But looking at the `increment_question_count` DB function, it only increments when under the limit. However, the **response field names don't match** what the frontend expects.

The edge function returns `quotaCheck.subscription.questions_used` (nested under `subscription`), but `StudentDashboard.tsx` line 392 accesses `quotaCheck.questionsUsed` and `quotaCheck.questionsLimit` (top-level, no nesting).

**Impact:** When a student hits their limit, the error message shows `undefined of undefined questions` instead of actual numbers. Confusing UX during a demo.

**Fix:** In `StudentDashboard.tsx`, change:
- `quotaCheck.questionsUsed` to `quotaCheck.subscription?.questions_used`
- `quotaCheck.questionsLimit` to `quotaCheck.subscription?.questions_limit`

### 2. Double Toast on Login Failure
**File:** `src/pages/Auth.tsx` (lines 104-122)
**Problem:** When login fails, the code shows a specific toast (line 106/108/110), then `throw error` (line 112), which is caught at line 118-119 where `toast.error(error.message)` fires **again** with the raw error. User sees two error toasts for one mistake.

**Fix:** Remove `toast.error(error.message)` from the catch block (line 119), or remove the throw and use `return` after the specific error toast.

### 3. "Learn" Tab in New Dashboard is a Dead End
**File:** `src/components/dashboard/DashboardLayout.tsx` (lines 51-70)
**Problem:** The "Learn" view just shows a placeholder card with a button that navigates to `/dashboard?view=student` (the legacy dashboard). There's no inline learning experience. A demo user clicking "Learn" from the sidebar hits a wall -- they see "Start a Learning Session" with a button that takes them to a completely different UI.

**Fix:** Either embed the TutorChat/question interface directly in the Learn view, or redirect seamlessly without showing the placeholder.

### 4. Sidebar Streak Always Shows 0
**File:** `src/components/dashboard/DashboardLayout.tsx` (line 170)
**Problem:** The `DashboardLayout` passes `streak={0}` hardcoded to `DashboardSidebar`. The streak is calculated in `DashboardHome` but never passed back up. The sidebar streak badge never shows.

**Fix:** Calculate streak at the `DashboardLayout` level and pass it to both `DashboardSidebar` and `DashboardHome`.

---

## HIGH (Will Cause Confusion During Demo)

### 5. Subscription Not Loaded in New Dashboard
**File:** `src/components/dashboard/DashboardLayout.tsx`
**Problem:** The new sidebar dashboard (`DashboardLayout`) does not load or display the subscription/quota status anywhere. Students don't see how many questions they have left. Only the legacy `StudentDashboard` shows this information.

**Fix:** Add subscription loading and a quota indicator (e.g., in the sidebar or top bar).

### 6. "review" Tab Exists in Desktop Tabs But Missing from Mobile Dropdown
**File:** `src/components/dashboard/StudentDashboard.tsx` (line 845-848 vs 700-791)
**Problem:** The legacy StudentDashboard has a "review" tab in the desktop `TabsList` (line 845) but it's missing from the mobile `Select` dropdown (lines 700-791). Mobile users can never access the Spaced Repetition review tab.

**Fix:** Add `review` as a `SelectItem` in the mobile dropdown.

### 7. "velocity" Tab Content Exists But No Tab Trigger
**File:** `src/components/dashboard/StudentDashboard.tsx` (line 857-859)
**Problem:** There's a `TabsContent value="velocity"` that renders `LearningVelocityReport`, but there's no corresponding tab trigger in either the mobile or desktop tab bars. This content is completely unreachable.

**Fix:** Either add a tab trigger for "velocity" or remove the orphaned `TabsContent`.

### 8. Onboarding Doesn't Track Completion State
**File:** `src/components/dashboard/OnboardingFlow.tsx` (lines 75-83), `src/pages/Dashboard.tsx` (line 113-115)
**Problem:** The onboarding completion just updates `updated_at` on the profile. The dashboard checks if the account was created less than 5 minutes ago to show onboarding. This means:
- If a user takes 6+ minutes to complete signup steps, they'll never see onboarding
- If the page refreshes within 5 minutes, they'll see onboarding again even if completed
- There's no persistent `onboarding_completed` flag

**Fix:** Add an `onboarding_completed` boolean column to profiles, set it on completion, and check it in the Dashboard.

### 9. DashboardHome Study Time is Inaccurate
**File:** `src/components/dashboard/DashboardHome.tsx` (line 66)
**Problem:** Study time is estimated as `(todayCount || 0) * 5` (5 minutes per question). This is a rough guess. The platform already has `teaching_sessions` with actual timestamps, but the DashboardHome doesn't use them. A student who spent 2 hours learning could see "15 minutes" if they only asked 3 questions.

**Fix:** Calculate actual time from `teaching_sessions` timestamps (like `useLiveProgress` already does).

---

## MEDIUM (Polish Issues)

### 10. Navigation Missing Languages
**File:** `src/components/landing/Navigation.tsx` (lines 17-26)
**Problem:** The language selector in the landing nav only has 8 languages (English, Hindi, Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali), but the platform supports 15 languages. Missing: Gujarati, Punjabi, Spanish, French, German, Chinese, Arabic.

**Fix:** Add the missing 7 languages to the `languages` array.

### 11. Competitive Exam Education Level Mismatch
**File:** `src/components/dashboard/StudentDashboard.tsx` (line 108)
**Problem:** Auth signup uses `competitive_exam` as education level, but `getSubjectsByEducationLevel` checks for `competitive-exam` (hyphen vs underscore). UPSC/competitive exam students will fall through to the school grade-based logic, potentially seeing wrong subjects.

**Fix:** Change line 108 from `'competitive-exam'` to `'competitive_exam'` to match what Auth stores.

### 12. Admin/Reviewer Buttons Don't Show in New Dashboard
**File:** `src/pages/Dashboard.tsx` (line 265-296) and `src/components/dashboard/DashboardLayout.tsx`
**Problem:** When admin users are on the new sidebar dashboard (line 265-296), there are no Admin Panel or Expert Review buttons. These buttons only exist in the fallback parent/demo view (lines 306-325). Admins using the student-view dashboard can't access their admin panel.

**Fix:** Add admin navigation options in the `DashboardLayout` top bar or sidebar.

---

## Summary Table

| # | Severity | Issue | File |
|---|----------|-------|------|
| 1 | CRITICAL | Quota error shows "undefined of undefined" | StudentDashboard.tsx |
| 2 | CRITICAL | Double error toast on login failure | Auth.tsx |
| 3 | CRITICAL | "Learn" tab is a dead-end placeholder | DashboardLayout.tsx |
| 4 | CRITICAL | Streak always 0 in sidebar | DashboardLayout.tsx |
| 5 | HIGH | No quota display in new dashboard | DashboardLayout.tsx |
| 6 | HIGH | "review" tab missing on mobile | StudentDashboard.tsx |
| 7 | HIGH | "velocity" tab content unreachable | StudentDashboard.tsx |
| 8 | HIGH | Onboarding has no persistent state | OnboardingFlow.tsx + Dashboard.tsx |
| 9 | HIGH | Study time wildly inaccurate | DashboardHome.tsx |
| 10 | MEDIUM | Navigation missing 7 languages | Navigation.tsx |
| 11 | MEDIUM | Competitive exam subject mismatch | StudentDashboard.tsx |
| 12 | MEDIUM | Admin buttons missing from new dashboard | DashboardLayout.tsx |

## Implementation Order

1. Fix #1 (quota undefined) and #2 (double toast) -- 5 minutes each, highest demo-breaking risk
2. Fix #11 (competitive_exam mismatch) -- 1 line change, silent bug
3. Fix #4 (streak) and #9 (study time) -- data accuracy for dashboard
4. Fix #3 (Learn tab dead-end) -- embed learning or smart redirect
5. Fix #6 and #7 (orphaned/missing tabs) -- tab consistency
6. Fix #5 and #12 (quota/admin in new dashboard) -- feature completeness
7. Fix #8 (onboarding persistence) -- requires DB migration
8. Fix #10 (navigation languages) -- cosmetic

All fixes are code-only except #8 which needs a database column addition. No fake fixes -- each issue is verified by reading the exact lines where the bug occurs.
