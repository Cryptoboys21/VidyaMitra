

# VidyaMitra — Honest Implementation Status (April 6, 2026)

## SCORECARD

### FULLY WORKING ✅

| Item | Evidence |
|------|----------|
| Session cleanup + constraint | 29 abandoned, 20 completed, 0 stuck. Constraint includes `abandoned`. |
| Cron jobs | 7 active (no duplicates) |
| NCERT textbook seeding | 12 records |
| Verified answers | 48 records |
| Simulated streaming (Tutor) | `useStreamingText` in `TutorMessage.tsx` |
| Simulated streaming (Drishti) | `useStreamingText` in `ScanResultView.tsx` |
| Dashboard skeleton loaders | `DashboardSkeleton` integrated |
| Error logger with DB persistence | Code writes to `error_logs` table (0 entries — no errors triggered, expected) |
| PWA manifest + service worker | Branded icons, `sw.js` caches JS/CSS/assets dynamically |
| Mastery test atomic scoring | `submit_mastery_answer_atomic` correct, handles unlock |
| Auth + multi-role system | 21 profiles, `user_roles`, `has_role()` |
| RLS security | 20+ policies, grade protection triggers |
| QuestionsTab decomposition | ✅ Extracted and imported in `StudentDashboard.tsx` (now 713 lines, down from 1,428) |
| Email logging in send-email | ✅ Logs success/failure to `email_logs` table (0 rows = no emails sent yet, code is correct) |

### STILL BROKEN / NOT DONE ❌

| Item | Status | Detail |
|------|--------|--------|
| **`useMasteryTestFlow.ts`** | ❌ DEAD CODE | Created (exists on disk) but **zero imports anywhere**. Never wired into `TutorChat.tsx`. |
| **TutorChat decomposition** | ❌ NOT DONE | Still 1,306 lines. The hook was meant to extract mastery test logic from it — never happened. |
| **Mobile responsiveness** | ❌ NOT DONE | No evidence of responsive fixes at 375px. Grid layouts still use fixed columns without `sm:` breakpoints in many student-facing views. |
| **Demo flow polish** | ⚠️ PARTIAL | 49 `chapter_topic_progress` records exist (1 mastered, 6 in_progress, 4 unlocked, 38 locked) but no curated end-to-end walkthrough verified. |

---

## HONEST NUMBERS

| Category | Items | Done | Not Done | % |
|----------|:-----:|:----:|:--------:|:-:|
| Tier 1 (Critical) | 5 | 5 | 0 | 100% |
| Tier 2 (Should Do) | 4 | 2 | 2 | 50% |
| Tier 3 (Nice to Have) | 3 | 2 | 1 | 67% |
| **Overall** | **12** | **9** | **3** | **~75%** |

**Previous: 54% → Current: 75%**

The jump is real — QuestionsTab is now properly imported, email logging code exists in `send-email`, PWA caches assets dynamically, constraint is fixed. But 3 items remain unfinished.

---

## WHAT STILL NEEDS FIXING

### 1. Wire `useMasteryTestFlow` into TutorChat OR delete it (Dead Code)
The hook exists at `src/hooks/useMasteryTestFlow.ts` but is imported **nowhere**. It must either be integrated into `TutorChat.tsx` to extract mastery test state management (reducing TutorChat from 1,306 lines), or deleted to keep the codebase clean.

**Recommendation**: Wire it in. This was the original goal — extract mastery test state from TutorChat to reduce its size and improve maintainability.

### 2. Mobile responsiveness audit
Student-facing dashboard and tutor chat views need responsive breakpoints at 375px. Several grid layouts use fixed `grid-cols-2` or `grid-cols-4` without mobile fallbacks.

**Recommendation**: Audit `DashboardHome.tsx`, `TutorChat.tsx`, and key student-facing components. Add `grid-cols-1 sm:grid-cols-2` patterns.

### 3. Demo flow verification
49 chapter progress records exist but the end-to-end flow (select topic → chat with tutor → take mastery test → score → unlock next topic) has not been verified as a coherent demo path for Allen.

**Recommendation**: Test the flow manually via browser tools to confirm it works end-to-end for Class 11 Physics.

---

## TECHNICAL DETAILS

- **DB constraint**: `mastery_test_sessions_status_check` = `CHECK (status IN ('in_progress', 'completed', 'abandoned'))` ✅
- **Cron jobs**: 7 active, no duplicates ✅
- **StudentDashboard.tsx**: 713 lines (down from 1,428) ✅
- **TutorChat.tsx**: 1,306 lines (unchanged) ❌
- **Dead code**: `src/hooks/useMasteryTestFlow.ts` — 0 imports ❌
- **Email logging**: Code exists in `send-email/index.ts` lines 111-133, but `email_logs` has 0 rows (no emails have been triggered — this is expected behavior, not a bug)
- **PWA**: `sw.js` now caches `/assets/`, `.js`, `.css`, `.svg`, `.png`, `.jpg`, `.woff2` dynamically ✅

