

# VidyaMitra — Honest Implementation Status Report (April 4, 2026)

---

## SCORECARD: What's Actually Working vs What's Broken

### IMPLEMENTED AND WORKING (verified)

| Item | Status | Evidence |
|------|--------|----------|
| NCERT textbook seeding | ✅ Working | 12 records in `curriculum_textbook_references` |
| Verified answers seeding | ✅ Working | 48 records in `verified_answers` |
| Simulated streaming (Tutor) | ✅ Working | `useStreamingText` hook integrated in `TutorMessage.tsx` |
| Simulated streaming (Drishti) | ✅ Working | Hook integrated in `ScanResultView.tsx` |
| Dashboard skeleton loaders | ✅ Working | `DashboardSkeleton.tsx` + 5 dashboard components updated |
| Error logger with DB persistence | ✅ Working (code) | `errorLogger.ts` batches to `error_logs` table, 0 entries logged (no errors triggered yet — expected) |
| PWA manifest + service worker | ✅ Working (basic) | `manifest.json`, `sw.js`, registration in `index.html` |
| Cron jobs registered | ✅ Registered | 8 active cron jobs including 2 for cleanup |
| Mastery test atomic scoring | ✅ Working | `submit_mastery_answer_atomic` function is correct |
| Auth + multi-role system | ✅ Working | 21 profiles, `user_roles` table, `has_role()` function |
| RLS security hardening | ✅ Working | 20+ policies, triggers for grade protection, wallet manipulation blocked |

### BROKEN / NOT ACTUALLY WORKING

| Item | Status | Root Cause |
|------|--------|------------|
| **Stuck session cleanup** | ❌ BROKEN | CHECK constraint on `mastery_test_sessions` only allows `'in_progress'` and `'completed'`. The edge function tries to set `status = 'abandoned'` — **silently fails every time**. The cron has been running daily doing nothing. **29 sessions remain stuck.** |
| **`useMasteryTestFlow` hook** | ❌ DEAD CODE | Created but **never imported** anywhere. Zero usage across the codebase. The refactoring it was meant to accomplish was not completed. |
| **`QuestionsTab` component** | ❌ DEAD CODE | Created but **never imported** in `StudentDashboard.tsx` or anywhere else. The decomposition was not completed. |
| **Component decomposition** | ❌ NOT DONE | Plan said to extract tab content from `StudentDashboard.tsx` and mastery test state from `TutorChat.tsx`. Neither file was actually refactored to use the new extractions. Both remain monoliths. |
| **Mobile responsiveness audit** | ❌ NOT DONE | No evidence of any responsive class changes. Many grids use fixed `grid-cols-2` without `sm:` breakpoints. No audit was performed. |
| **Email delivery monitoring** | ❌ NOT DONE | No logging additions to `send-email` function. |
| **Demo flow (Class 11 Physics)** | ⚠️ PARTIAL | Textbooks are seeded but no curated `chapter_topic_progress` walkthrough exists. 49 progress records exist but unclear if they form a coherent demo path. |

### PWA — WORKING BUT WEAK

| Issue | Detail |
|-------|--------|
| Icons | Uses `placeholder.svg` for both 192x192 and 512x512 icons — will show generic icon on mobile home screen |
| Offline | Only caches `/`, `/manifest.json`, `/placeholder.svg` — app is effectively unusable offline |
| No install prompt | No `beforeinstallprompt` handling |

---

## HONEST IMPLEMENTATION PERCENTAGE

| Category | Items Planned | Fully Working | Broken/Dead | % Complete |
|----------|:---:|:---:|:---:|:---:|
| Tier 1 (Critical) | 5 | 3 | 2 | 60% |
| Tier 2 (Should Do) | 4 | 2 | 2 | 50% |
| Tier 3 (Nice to Have) | 3 | 0.5 | 2.5 | 17% |
| **Overall** | **12** | **5.5** | **6.5** | **~46%** |

**Honest overall plan completion: 46%**

---

## WHAT NEEDS FIXING (Implementation Plan)

### Fix 1: Stuck Session Cleanup (CRITICAL)
The CHECK constraint must be altered to allow `'abandoned'` status, OR the cleanup function must use `'completed'` instead.
- Migration: `ALTER TABLE mastery_test_sessions DROP CONSTRAINT mastery_test_sessions_status_check; ALTER TABLE mastery_test_sessions ADD CONSTRAINT mastery_test_sessions_status_check CHECK (status IN ('in_progress', 'completed', 'abandoned'));`
- Then re-trigger the cleanup function
- This unblocks 29 students who may have locked topics

### Fix 2: Remove or Integrate Dead Code
- `useMasteryTestFlow.ts` — either integrate into `TutorChat.tsx` or delete
- `QuestionsTab.tsx` — either import into `StudentDashboard.tsx` replacing inline code, or delete
- Dead code in a demo codebase is a red flag for Allen's technical due diligence

### Fix 3: Complete Component Decomposition
- Actually refactor `StudentDashboard.tsx` to import `QuestionsTab`
- Actually refactor `TutorChat.tsx` to use `useMasteryTestFlow`
- This is the stated goal but the wiring was never done

### Fix 4: Mobile Responsiveness
- Audit critical screens at 375px (mobile) viewport
- Add `sm:` / `md:` responsive breakpoints to grid layouts in dashboard, tutor chat, and mastery test views
- Fix sidebar collapse behavior

### Fix 5: PWA Icons
- Replace `placeholder.svg` with actual VidyaMitra branded icons (192x192 PNG and 512x512 PNG)

### Fix 6: Email Monitoring
- Add delivery status logging to the `send-email` edge function (log success/failure to `error_logs` or a dedicated table)

---

## TECHNICAL DETAILS

- **Stuck sessions root cause**: `mastery_test_sessions_status_check` constraint = `CHECK (status IN ('in_progress', 'completed'))`. The `cleanup-stuck-sessions` function sets `status = 'abandoned'` which violates this constraint. The error is logged server-side but the function still returns HTTP 200 with `stuckTestsCleaned: 29` (misleading — it counted rows to update but the update failed).
- **Dead code files**: `src/hooks/useMasteryTestFlow.ts` (created but 0 imports), `src/components/dashboard/QuestionsTab.tsx` (created but 0 imports)
- **Cron duplication**: Jobs 8 and 9 are both `cleanup-stuck-sessions-daily` and `daily-cleanup-stuck-sessions` running at the same time `0 3 * * *` — duplicated, and both fail silently

