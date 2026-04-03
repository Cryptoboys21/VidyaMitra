
# VidyaMitra — Plan Completion Status & Remaining Work

## What's DONE (Tier 1)

| Item | Status |
|------|--------|
| Seed NCERT textbooks | **DONE** — 12 verified textbook references in database |
| Add simulated streaming to tutor responses | **DONE** — `useStreamingText` hook + TutorMessage integration |
| Skeleton loaders for Dashboard | **DONE** — `DashboardSkeleton.tsx` + multiple components updated |
| Fix loading states in BaselineGradeDisplay, LearningHistory, etc. | **DONE** |

## What's STILL PENDING

### Tier 1 — Critical (Must Do)

1. **Clean up 29 stuck mastery test sessions** — Still 29 sessions in `in_progress` older than 24h. The cron job was planned but cron schema is inaccessible (permission denied). Need to clean these via an edge function call or insert tool, and set up the cron via the insert tool with `net.http_post`.

2. **Build 1 complete demo flow** — No evidence of a curated Class 11 Physics NCERT Chapter 1 walkthrough with pre-seeded topic progression. This means seeding `chapter_topic_progress` data and ensuring the UI shows a polished flow from topic selection → tutor chat → mastery test → unlock next topic.

### Tier 2 — Should Do

3. **Populate verified answers** for top 10 physics/math topics — `verified_answers` table has 0 rows. Need to seed ~50-100 verified answers for NCERT Physics/Math Class 11-12 key topics.

4. **Mobile responsiveness audit** — Current viewport is 647px. The `StudentDashboard.tsx` (1,428 lines) likely has layout issues at mobile widths. Need to check and fix critical screens: Dashboard Home, Tutor Chat, Mastery Test.

5. **Email delivery monitoring** — Resend is configured but no bounce/delivery tracking exists. Could add logging to the `send-email` function or use Lovable's email infrastructure.

6. **Add streaming to Drishti responses** — Drishti scan results come back as full responses with no typing animation. Need to apply the same `useStreamingText` hook to `ScanResultView.tsx`.

### Tier 3 — Nice to Have

7. **PWA manifest + service worker** — No PWA support exists. Need `manifest.json`, service worker for offline caching.

8. **Component decomposition** — `StudentDashboard.tsx` (1,428 lines) and `TutorChat.tsx` (1,306 lines) are monoliths. Break into smaller focused components.

9. **Error monitoring** — No Sentry/error tracking. `errorLogger.ts` exists but only logs to console.

10. **Payment integration** — User said to skip this for now.

---

## Implementation Plan

### Step 1: Clean up stuck mastery sessions
- Call `cleanup-stuck-sessions` edge function directly via curl
- Set up a daily cron job using `cron.schedule` + `net.http_post` via the insert tool

### Step 2: Seed verified answers
- Insert 50+ verified Q&A pairs for NCERT Class 11-12 Physics (Laws of Motion, Kinematics, Gravitation) and Math (Sets, Relations, Trigonometry) into the `verified_answers` table

### Step 3: Build demo flow for Class 11 Physics
- Ensure Chapter 1 (Physical World / Units & Measurements) has complete topic data in `curriculum_textbook_references`
- Verify tutor chat works end-to-end for these topics
- Ensure mastery test generation works for seeded content

### Step 4: Mobile responsiveness fixes
- Audit DashboardHome, TutorChat, StudentDashboard at 375px and 647px
- Fix overflow, sidebar collapse, and card layout issues

### Step 5: Add Drishti streaming
- Apply `useStreamingText` hook to `ScanResultView.tsx` for the AI feedback text

### Step 6: Component decomposition
- Extract tab content from `StudentDashboard.tsx` into separate components
- Extract mastery test state management from `TutorChat.tsx` into a custom hook

### Step 7: PWA setup
- Add `manifest.json` with app icons and metadata
- Add basic service worker for caching static assets

### Step 8: Error logging improvement
- Enhance `errorLogger.ts` to capture errors in a `error_logs` database table for admin review

---

## Technical Details

- **Stuck sessions**: Will use `supabase--curl_edge_functions` to trigger cleanup, then set up cron via SQL insert
- **Verified answers schema**: Existing table has columns for question, answer, subject, topic, source, difficulty
- **Demo flow**: Requires coordination between `curriculum_textbook_references`, `student_textbooks`, `chapter_topic_progress`, and the tutor/mastery edge functions
- **Mobile fixes**: Focus on Tailwind responsive classes (`sm:`, `md:`, `lg:`) and flex/grid layouts
- **PWA**: `vite-plugin-pwa` for automatic manifest and service worker generation
- **Component decomposition**: Pure refactor, no behavior changes — extract into co-located files

Payment integration is explicitly excluded per user request.
