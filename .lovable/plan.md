

# Remove Fake Data Numbers from Pratibimb Page

## Problem
Multiple sections display fabricated statistics (500+ Classrooms, 12,000+ Students, 10,000+ Homework Graded, 92% Parents, etc.) and a fake testimonial quote. These are misleading since the platform is new.

## What Gets Removed/Changed

### 1. Hero Section — Remove Animated Counter Strip
**File**: `src/components/pratibimb/PratibimbHero.tsx`

- Remove the `AnimatedCounter` component entirely (lines 7-24)
- Remove the counter strip at the bottom (lines 167-178) showing "500+ Classrooms", "12,000+ Students", "200+ Teachers"
- Keep "28 AI Subject Tutors" — this is a real product feature count, not a usage stat
- Replace the counter strip with a simple feature highlight strip: "28 AI Subject Tutors | CBSE, ICSE & State Boards | AI-Powered Grading | Daily Parent Reports"

### 2. Stats Section — Replace Fake Usage Numbers with Real Feature Facts
**File**: `src/components/pratibimb/PratibimbStats.tsx`

- Remove "10,000+ Homework Assignments Graded by AI" (fake usage stat)
- Remove "92% Parents Feel More Connected" (fake survey stat)
- Remove "10 min Average Setup Time" (unverified claim)
- Keep "28 Subject-Specific AI Tutors" (real feature)
- Replace entire section with factual capability highlights (no animated counters for fake numbers):
  - "28 Subject-Specific AI Tutors" (real)
  - "8+ Boards Supported" (real — CBSE, ICSE, Maharashtra, Karnataka, Tamil Nadu, UPSC, JEE, NEET)
  - "Automated AI Grading" (capability, not a number)
  - "Daily Parent Reports" (capability, not a number)
- Keep the board badges row — those are real supported boards

### 3. Dashboard Mockup — Remove Fake Student/Class Numbers
**File**: `src/components/pratibimb/PratibimbHero.tsx`

- The dashboard mockup shows "342 Students", "12 Classes", "Avg Score 78%", specific class names with student counts
- These are illustrative UI mockup elements showing what the dashboard looks like — they are acceptable as a demo preview
- No change needed here — it's clearly a UI preview, not a claim

### 4. CTA Section — Remove Fake Testimonial
**File**: `src/components/pratibimb/PratibimbCTA.tsx`

- Remove the fake testimonial quote from "Principal, Pune CBSE School" (lines 54-69)
- Keep all trust badges (No credit card, Free for first 50 students, etc.) — these are policy statements, not fake stats
- Remove "Free for first 50 students" badge if this isn't an actual offer; otherwise keep it

### 5. Pain Points Section — No Changes
The pain points section describes scenarios (a day without vs with Pratibimb). These are narrative illustrations, not fake data claims. No changes needed.

## Technical Details

### Files Modified
- `src/components/pratibimb/PratibimbHero.tsx` — remove AnimatedCounter component + counter strip, replace with feature highlight strip
- `src/components/pratibimb/PratibimbStats.tsx` — replace fake usage numbers with real capability highlights, keep board badges
- `src/components/pratibimb/PratibimbCTA.tsx` — remove fake testimonial block

### No files created or deleted
### No dependencies changed

