

# Pratibimb Page Fixes — Accuracy, Board Coverage, and Richer Mockups

## Issues Found

### 1. Attendance References (We are NOT an ERP)
- **PratibimbPainPoints.tsx line 5**: "Checking attendance registers manually"
- **PratibimbPainPoints.tsx line 13**: "Dashboard shows all attendance auto-logged"
- These must be replaced with pain points we actually solve (homework, progress tracking, etc.)

### 2. "Built for Indian education" — Missing International Support
- **PratibimbHero.tsx line 138**: Says "Built for Indian education" only
- **PratibimbStats.tsx line 6**: Says "CBSE, ICSE, State Boards & Competitive Exams" — no mention of international
- **PratibimbCTA.tsx line 44**: Says "CBSE & State Board ready" — no mention of international
- Need to add international curricula (IB, Cambridge/IGCSE, etc.)

### 3. Board Count is Wrong — We Support ALL Indian State Boards
- **PratibimbStats.tsx line 6**: Says "8+ Boards Supported" — this is far too low
- **PratibimbStats.tsx line 11**: Board badges list only 8 boards — needs to include all 28+ state boards plus international boards
- India has 28+ state boards + CBSE + ICSE + competitive exams + international = 35+ supported

### 4. Feature Mockups Are Empty Skeletons
- **PratibimbFeatures.tsx lines 169-181**: All four persona mockups (Principal, Teacher, Parent, Student) show the same pattern: 3 stat numbers at top + 3 skeleton placeholder rows (gray bars)
- These gray bars convey nothing — each persona mockup needs actual representative UI elements showing what that role sees

### 5. Hero Mockup Dashboard is Fine
- The hero section dashboard mockup (classrooms, homework percentages, AI grading indicator) is acceptable as an illustrative UI preview — no changes needed there

---

## Plan

### File 1: `src/components/pratibimb/PratibimbPainPoints.tsx`

**Replace attendance-related pain points with actual platform capabilities:**

Without Pratibimb (line 5):
- OLD: "8 AM: Checking attendance registers manually"
- NEW: "8 AM: No idea which students did yesterday's homework"

With Pratibimb (line 13):
- OLD: "8 AM: Dashboard shows all attendance auto-logged"
- NEW: "8 AM: Dashboard shows all homework submissions graded overnight by AI"

---

### File 2: `src/components/pratibimb/PratibimbHero.tsx`

**Update the tagline to include international education:**

Line 138:
- OLD: "Built for Indian education . CBSE, ICSE, State Boards supported . No hardware required"
- NEW: "Built for Indian & International education . CBSE, ICSE, All State Boards, IB, IGCSE supported . No hardware required"

Line 153 feature strip:
- OLD: "CBSE, ICSE & State Boards"
- NEW: "CBSE, ICSE, All State Boards & International Curricula"

---

### File 3: `src/components/pratibimb/PratibimbStats.tsx`

**Fix board count and add international + all state boards:**

- Change "8+ Boards Supported" to "35+ Boards & Curricula Supported"
- Change description to "CBSE, ICSE, All Indian State Boards, IB, IGCSE & Competitive Exams"
- Expand board badges to include all major state boards and international: CBSE, ICSE, IB, IGCSE, Maharashtra, Karnataka, Tamil Nadu, Kerala, Andhra Pradesh, Telangana, Gujarat, Rajasthan, UP Board, Bihar, West Bengal, MP Board, UPSC, JEE, NEET

---

### File 4: `src/components/pratibimb/PratibimbCTA.tsx`

**Update trust badge:**

Line 44:
- OLD: "CBSE & State Board ready"
- NEW: "All Indian & International Boards supported"

---

### File 5: `src/components/pratibimb/PratibimbFeatures.tsx`

**Replace skeleton mockups with role-specific visual content for all 4 personas:**

Currently lines 169-181 show identical gray skeleton bars for all roles. Replace with:

**Principal mockup** — Show a mini analytics view:
- A small bar chart (3 CSS bars of different heights representing class performance)
- An "At-Risk Students" alert row with a warning icon and student names
- A "Top Performing Class" highlight

**Teacher mockup** — Show a homework grading view:
- A list of 3 student submission rows with name, subject, AI grade (A+, B, C+), and a "Review" badge
- A "Grading Complete" progress bar at the bottom

**Parent mockup** — Show a daily report card view:
- Child's name and today's date header
- Subject-wise mastery bars (Math 85%, Science 72%, English 90%) as colored progress bars
- A "Homework: 3/4 completed" status line

**Student mockup** — Show a learning dashboard view:
- A streak flame icon with "7 Day Streak"
- An EduCoins wallet badge
- A "Next: Chapter 5 - Quadratic Equations" roadmap item
- A mini mastery ring/progress indicator

Each mockup keeps the browser chrome header (colored dots + title) but replaces the stats grid + skeleton rows with the role-specific visuals described above.

---

### File 6: `src/components/pratibimb/PratibimbForWhom.tsx`

**Update school card to mention international:**

Line 8 title:
- OLD: "Schools (CBSE / ICSE / State)"
- NEW: "Schools (CBSE / ICSE / State / IB / IGCSE)"

Line 9 description: Add "including international curricula like IB and Cambridge IGCSE" to the text.

---

## Summary of Changes

| File | Change |
|---|---|
| PratibimbPainPoints.tsx | Replace 2 attendance references with homework/grading pain points |
| PratibimbHero.tsx | Add international education mention in tagline + feature strip |
| PratibimbStats.tsx | Fix board count to 35+, add all state boards + IB/IGCSE badges |
| PratibimbCTA.tsx | Update trust badge to include international |
| PratibimbFeatures.tsx | Replace all 4 skeleton mockups with rich, role-specific visual UI |
| PratibimbForWhom.tsx | Add IB/IGCSE to school card title and description |

No new files. No new dependencies. All changes are text/UI updates within existing components using existing Tailwind + framer-motion + lucide-react.

