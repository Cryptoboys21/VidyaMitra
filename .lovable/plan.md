
# Deep Platform Audit -- Round 2 (Post-Fix)

This audit builds on the 12 issues already fixed. After reading every critical file end-to-end, here are the NEW issues found that will cause failures during demos.

---

## CRITICAL (Will Break During Demo)

### 1. Demo Page (/demo) Does NOT Show the Demo Tutor Interface
**File:** `src/pages/Demo.tsx`
**Problem:** The `/demo` page is a static marketing page with a "Try Free Demo" button that just redirects to `/auth?source=demo`. It does NOT render the `QuickStartDemo` component anywhere. The actual demo interface only appears inside `DemoDashboard`, which only renders when `profile.account_type === 'demo'`. But the dashboard routing at line 264 of `Dashboard.tsx` sends ALL students with `account_type !== 'demo'` to the sidebar layout -- meaning a user who signs up via `/auth?source=demo` gets the `demo` account type but then hits the fallback parent/demo section at line 334, which is correct. HOWEVER, the `/demo` page itself is misleading -- it shows no interactive demo and just bounces users to auth, which is confusing.

**Impact:** Demo visitors see a static page with no interactivity. They must sign up first, then get routed to the dashboard. The "demo" experience feels broken.

**Fix:** Either embed `QuickStartDemo` directly on `/demo` page (with auth check inline), or make the "Try Free Demo" button more clearly explain the signup requirement and redirect to `/dashboard` after auth.

### 2. Exam Mode Check Uses Wrong Education Level String
**File:** `src/components/dashboard/StudentDashboard.tsx` (line 992)
**Problem:** The exam mode visibility check on line 992 uses `competitive-exam` (hyphen), but Auth stores `competitive_exam` (underscore). So UPSC/competitive exam students will NOT see the "Choose Exam Mode" button.

**Fix:** Change line 992 from `'competitive-exam'` to also include `'competitive_exam'`:
```typescript
profile.education_level === 'competitive_exam' || profile.education_level === 'competitive-exam'
```

### 3. check-quota Increments Count BEFORE Returning -- Question Consumed Even If Tutor Fails
**File:** `supabase/functions/check-quota/index.ts` (lines 91-96)
**Problem:** The `check-quota` function calls `increment_question_count` which atomically increments the counter AND returns the result. This happens BEFORE the actual tutor invocation in `StudentDashboard.tsx`. If the tutor edge function fails (network error, AI timeout, etc.), the question is already consumed. The student loses a question credit without getting an answer.

**Impact:** On flaky networks or AI service hiccups, students burn through their quota without receiving responses.

**Fix:** Move quota increment to AFTER a successful tutor response, or add a "rollback" call if the tutor invocation fails. The cleanest fix: change `check-quota` to only CHECK (not increment), and create a separate `consume-question` function called after successful response.

### 4. No Subscription Created for New Users on First Dashboard Load
**File:** `src/components/dashboard/DashboardLayout.tsx` (line 78-89) and `StudentDashboard.tsx` (line 221-235)
**Problem:** Both `DashboardLayout.loadSubscription()` and `StudentDashboard.loadSubscription()` use `.maybeSingle()` which returns null if no subscription exists. The `check-quota` edge function DOES create a free subscription if none exists, but only when a question is submitted. Until a student asks their first question, the subscription is null everywhere in the UI. This means:
- The quota bar in `DashboardLayout` shows nothing (subscription is null, line 256-260 skipped)
- The quota card in `StudentDashboard` shows nothing (subscription null, line 636 condition fails)
- New users see no indication of their plan or limits

**Impact:** A brand new user sees no plan information. Confusing during demo.

**Fix:** Add a "create subscription if null" block after the `.maybeSingle()` call in both components, matching the same logic in `check-quota`.

---

## HIGH (Will Cause Confusion During Demo)

### 5. TutorChat Loads from `teaching_sessions` but Tutor Functions Write to Different Table
**File:** `src/components/dashboard/TutorChat.tsx` (line 155-160) vs `supabase/functions/chat-with-tutor/index.ts` (line 65-80)
**Problem:** `TutorChat.tsx` loads existing conversations from the `teaching_sessions` table (filtering by `question_id` and `is_active`). But the `chat-with-tutor` edge function reads/writes to `tutor_conversations` table. This means:
- If a student opens a chat, the frontend checks `teaching_sessions`
- But the tutor function stores messages in `tutor_conversations`
- On re-open, the frontend may not find the conversation (it's in the wrong table)

However, the specialized tutor functions (e.g., `tutor-math`) may write to `teaching_sessions`. Need to verify this is consistent.

**Impact:** Potential for lost conversation state on session resume. Needs verification of which table each tutor function writes to.

**Fix:** Audit all tutor functions to ensure they write to the same table that `TutorChat.tsx` reads from (`teaching_sessions`).

### 6. DemoDashboard Fails Silently When No demo_sessions Row Exists
**File:** `src/components/dashboard/DemoDashboard.tsx` (lines 24-41)
**Problem:** `loadDemoProgress` uses `.single()` (line 32) which throws if no row exists (PGRST116). The error is caught silently, but this means the DemoDashboard will always show 0/3 questions used even if the user has actually used questions through a different session ID.

**Fix:** Change `.single()` to `.maybeSingle()` and add proper null handling.

### 7. QuickStartDemo Creates demo_session with `upsert` on `session_id` But Session Can Be Stale
**File:** `src/components/landing/QuickStartDemo.tsx` (lines 89-104)
**Problem:** The component creates a `session_id` via `crypto.randomUUID()` stored in localStorage. On mount, it upserts a `demo_sessions` row. But if the user clears localStorage, a new session_id is generated, creating an orphaned session. The old session's `questions_asked` count is lost, effectively giving the user unlimited demo questions by clearing localStorage.

**Impact:** Demo limit can be bypassed. Not critical for honest demos but a leaky abstraction.

**Fix:** Track demo limits per `user_id` (not session_id) in the edge function. The edge function already validates by user, but the session-based tracking can be gamed.

### 8. Undergraduate Education Level Not Handled in Dashboard Routing
**File:** `src/pages/Dashboard.tsx` (lines 106-110)
**Problem:** The UPSC dashboard check on line 108 only triggers for `education_level === 'competitive_exam'`. But the Auth page also has `undergraduate` and `postgraduate` education levels. Students who select these during signup will fall through to the generic student dashboard, which works but misses the `undergraduate` subjects mapping (only `college` is checked in `getSubjectsByEducationLevel`). The Auth form uses `undergraduate` but `getSubjectsByEducationLevel` checks for `college` -- these don't match.

**Fix:** Add `'undergraduate'` and `'postgraduate'` to the check in `getSubjectsByEducationLevel` at line 108 of `StudentDashboard.tsx`:
```typescript
if (education_level === 'college' || education_level === 'undergraduate' || education_level === 'postgraduate' || ...)
```

---

## MEDIUM (Polish for Demo)

### 9. Session History Resume Doesn't Set question_id for TutorChat
**File:** `src/components/dashboard/StudentDashboard.tsx` (lines 1280-1288)
**Problem:** When a user selects a session from LearningHistory and clicks "Resume", the code sets `setActiveTab('questions')` and `setShowChat(true)`. But it never sets `currentQuestion` -- which means TutorChat won't have a `questionId` prop, and the chat will either crash or show an empty state.

**Fix:** The session resume needs to load the associated question and set `currentQuestion` before opening the chat.

### 10. Landing Page Language Switcher and Dashboard Language Selector Are Separate Implementations
**File:** `src/components/landing/Navigation.tsx` vs `src/components/dashboard/LanguageSelector.tsx`
**Problem:** The Navigation component has its own language array while the LanguageSelector has a different one. If a user changes language on the landing page, there's no guarantee the dashboard uses the same language context. Both should use the same `LanguageContext`.

**Impact:** Language preference may not persist across landing page and dashboard.

### 11. Profile `role` Column Still Exists But Shouldn't Be Trusted
**File:** `src/pages/Dashboard.tsx` (lines 84-87)
**Problem:** The role resolution falls back to `data.role` from the profiles table (e.g., `hasParentRole = roleData?.some(r => r.role === 'parent') || data.role === 'parent'`). Per security guidelines, roles should ONLY come from `user_roles` table. The `profiles.role` fallback creates a potential privilege escalation vector if someone manually sets their profile role.

**Fix:** Remove the `|| data.role === '...'` fallback for all role checks. Only use `user_roles` table data.

---

## Summary Table

| # | Severity | Issue | File |
|---|----------|-------|------|
| 1 | CRITICAL | /demo page has no interactive demo | Demo.tsx |
| 2 | CRITICAL | Exam mode hidden for competitive_exam students | StudentDashboard.tsx:992 |
| 3 | CRITICAL | Question quota consumed before tutor response | check-quota + StudentDashboard |
| 4 | CRITICAL | No subscription shown for new users | DashboardLayout + StudentDashboard |
| 5 | HIGH | TutorChat vs chat-with-tutor table mismatch | TutorChat.tsx vs edge function |
| 6 | HIGH | DemoDashboard .single() throws on no data | DemoDashboard.tsx:32 |
| 7 | HIGH | Demo limit bypassable via localStorage clear | QuickStartDemo.tsx |
| 8 | HIGH | undergraduate/postgraduate not mapped to subjects | StudentDashboard.tsx:108 |
| 9 | MEDIUM | Session resume doesn't load question context | StudentDashboard.tsx:1280 |
| 10 | MEDIUM | Language switcher inconsistency | Navigation vs LanguageSelector |
| 11 | MEDIUM | Profile role fallback is a security risk | Dashboard.tsx:84-87 |

## Implementation Order

1. Fix #4 (subscription for new users) -- immediate UX fix, ensures quota bar always shows
2. Fix #2 (exam mode string mismatch) -- 1-line change, silent bug for competitive exam users
3. Fix #8 (undergraduate/postgraduate mapping) -- add missing education levels to subject logic
4. Fix #1 (Demo page) -- embed QuickStartDemo or improve flow
5. Fix #6 (DemoDashboard .single()) -- change to .maybeSingle()
6. Fix #3 (quota pre-consumption) -- restructure check-quota to separate check from increment
7. Fix #5 (table mismatch audit) -- verify all tutor functions write to teaching_sessions
8. Fix #11 (role fallback removal) -- security hardening
9. Fix #9 and #10 -- polish
