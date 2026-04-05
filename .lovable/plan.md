

# VidyaMitra — Honest Implementation Status (April 4, 2026 — Post-Fixes)

---

## WHAT CHANGED SINCE LAST AUDIT

| Fix | Before | After |
|-----|--------|-------|
| Stuck sessions | 29 stuck in `in_progress` | ✅ All 29 now `abandoned` |
| CHECK constraint | Only `in_progress`, `completed` | ✅ Now includes `abandoned` |
| Dead code (`useMasteryTestFlow`, `QuestionsTab`) | Created but never imported | ✅ Deleted — codebase is clean |
| Duplicate cron job | Two jobs at same schedule | ✅ Removed duplicate, 7 jobs remain |
| PWA manifest | `placeholder.svg` icons | ✅ Branded icons (192x192, 512x512) |
| Error logger | Console only | ✅ Batches to `error_logs` table |

---

## CURRENT SCORECARD

### FULLY WORKING (Verified in DB + Code)

| Item | Evidence |
|------|----------|
| Session cleanup + cron | 29 sessions marked `abandoned`, constraint updated, cron active at 3 AM UTC |
| NCERT textbook seeding | 12 verified textbook references |
| Verified answers | 48 records seeded |
| Simulated streaming (Tutor) | `useStreamingText` in `TutorMessage.tsx` — 24 references across 3 files |
| Simulated streaming (Drishti) | `useStreamingText` in `ScanResultView.tsx` |
| Dashboard skeleton loaders | `DashboardSkeleton` imported in `Dashboard.tsx` |
| Error logger with DB persistence | Batches to `error_logs` table (0 entries — no errors triggered, expected) |
| PWA manifest + service worker | Branded icons, `sw.js`, registration in `index.html` |
| Mastery test atomic scoring | `submit_mastery_answer_atomic` — correct, handles chapter progress unlocking |
| Auth + multi-role system | 21 profiles, `user_roles` table, `has_role()` function |
| RLS security | Linter shows only 1 cosmetic warning (extension in public schema) |
| Cron jobs | 7 active jobs (cleanup, calibration, velocity, reviews, thresholds) |
| Dead code cleanup | `useMasteryTestFlow.ts` and `QuestionsTab.tsx` deleted |

### STILL NOT DONE

| Item | Status | Why It Matters |
|------|--------|----------------|
| **Component decomposition** | ❌ NOT DONE | `StudentDashboard.tsx` = 1,428 lines, `TutorChat.tsx` = 1,306 lines. Both remain monoliths. The dead code was deleted instead of integrated — so the refactoring goal was abandoned, not completed. |
| **Mobile responsiveness audit** | ❌ NOT DONE | 545 occurrences of `grid-cols-2` across 60 files. Many lack `sm:` breakpoints. No responsive fixes were applied. At 375px viewport, dashboard cards will overflow. |
| **Email delivery monitoring** | ❌ NOT DONE | `email_logs` table has 0 rows. No logging was added to the `send-email` edge function. |
| **Demo flow (Class 11 Physics)** | ⚠️ PARTIAL | 49 `chapter_topic_progress` records exist (1 mastered, 6 in_progress, 4 unlocked, 38 locked) but no curated end-to-end walkthrough was built. |
| **PWA offline capability** | ⚠️ WEAK | Service worker only caches 3 files (`/`, `/manifest.json`, `/placeholder.svg`). App is unusable offline. No `beforeinstallprompt` handling. |

---

## HONEST NUMBERS

| Category | Items | Done | Not Done | % |
|----------|:-----:|:----:|:--------:|:-:|
| Tier 1 (Critical) | 5 | 4 | 1 | 80% |
| Tier 2 (Should Do) | 4 | 1 | 3 | 25% |
| Tier 3 (Nice to Have) | 3 | 1.5 | 1.5 | 50% |
| **Overall** | **12** | **6.5** | **5.5** | **~54%** |

**Previous audit: 46% → Current: 54%**

The 8% improvement is real — stuck sessions fixed, dead code removed, PWA icons added, constraint corrected. But the big-ticket items (component decomposition, mobile responsiveness, email monitoring) were not touched.

---

## WHAT STILL NEEDS FIXING

### Priority 1: Mobile Responsiveness (High Impact, Medium Effort)
- Audit `StudentDashboard.tsx`, `TutorChat.tsx`, `DashboardHome.tsx` at 375px
- Add `sm:grid-cols-1` fallbacks to fixed `grid-cols-2` layouts
- Fix sidebar collapse behavior on mobile
- This affects every user on mobile — Allen's students are primarily mobile users

### Priority 2: Component Decomposition (Code Quality)
- `StudentDashboard.tsx` (1,428 lines) — extract tab content into separate components
- `TutorChat.tsx` (1,306 lines) — extract mastery test state into a hook
- Allen's technical due diligence will flag 1,400-line components as unmaintainable

### Priority 3: Email Delivery Monitoring
- Add success/failure logging to `send-email` edge function
- Log to `email_logs` table (already exists, 0 rows)
- Parent daily reports are a key differentiator — silent failures undermine trust

### Priority 4: Demo Flow Polish
- Ensure Class 11 Physics Chapter 1 has a complete walkthrough path
- Verify tutor → mastery test → unlock next topic flow works end-to-end
- This is what Allen will actually see in the demo

### Priority 5: PWA Offline (Nice to Have)
- Cache JS/CSS bundles in service worker, not just 3 files
- Add `beforeinstallprompt` handler for install prompt
- Cache last-viewed content for basic offline reading

---

## TECHNICAL DETAILS

- **Constraint fix confirmed**: `mastery_test_sessions_status_check` now allows `('in_progress', 'completed', 'abandoned')` — verified via `pg_constraint`
- **Security linter**: Only 1 warning (extension in public schema) — cosmetic, not a vulnerability
- **Database health**: 21 users, 183 teaching sessions, 49 chapter progress records, 20 completed + 29 abandoned mastery tests
- **Monolith sizes**: StudentDashboard 1,428 lines, TutorChat 1,306 lines — both exceed 500-line best practice by 2.5x
- **Grid responsiveness**: 545 `grid-cols-2` instances across 60 files — many are inside forms/admin views (acceptable) but dashboard cards and student-facing views need mobile breakpoints

