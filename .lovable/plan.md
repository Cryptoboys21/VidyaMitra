

# Pratibimb Mobile Text Alignment Fix Plan

## Issues Found (Verified via Screenshots)

### Issue 1: Hero Strip Items - Inconsistent Alignment
The strip items box ("28 AI Subject Tutors", "CBSE, ICSE, All State Boards & International Curricula", "AI-Powered Grading", "Daily Parent Reports") uses `flex-wrap justify-center` which on mobile causes items to stack vertically but with inconsistent horizontal positioning. Multi-word items like "CBSE, ICSE, All State Boards & International Curricula" wrap to two lines and look misaligned compared to single-line items.

**Fix**: On mobile, switch from `flex-wrap justify-center` to a vertical stack (`flex-col items-start`) so all items left-align cleanly. Remove the pipe separators entirely on mobile.

**File**: `src/components/pratibimb/PratibimbHero.tsx` (line ~147-155)

### Issue 2: Stats Capability Text - Center-Aligned Multiline Wrapping
The 2-column stats grid ("28 Subject-Specific AI Tutors", "35+ Boards & Curricula Supported") uses `text-center` which causes multi-line labels and descriptions to wrap with ragged centering. On a narrow 2-column layout, this looks misaligned. The descriptions ("CBSE, ICSE, All Indian State Boards, IB, IGCSE & Competitive Exams") are particularly hard to read center-aligned across 6+ lines.

**Fix**: On mobile, switch to `text-left` for the capability labels and descriptions within the 2-column grid, keeping icons centered above.

**File**: `src/components/pratibimb/PratibimbStats.tsx` (line ~30-38)

### Issue 3: Stats Board Tags Overlap with Feedback FAB
The horizontal board tags row ("CBSE", "ICSE", "IB", etc.) at the bottom of the stats section gets partially hidden behind the floating feedback button on the right side.

**Fix**: Add right padding on mobile (`pr-16 md:pr-0`) to the board tags container so the last tags don't sit behind the FAB.

**File**: `src/components/pratibimb/PratibimbStats.tsx` (line ~44)

### Issue 4: CTA Section Bottom Text Cut by FAB
The CTA subtitle text at ~85% scroll gets clipped by the feedback button on mobile.

**Fix**: Add right padding to the CTA text container on mobile.

**File**: `src/components/pratibimb/PratibimbCTA.tsx` (line ~33)

---

## Technical Changes

### File 1: `src/components/pratibimb/PratibimbHero.tsx`
Change the strip items container from:
```
className="flex flex-wrap items-center justify-center gap-4 md:gap-6 ..."
```
To:
```
className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center sm:justify-center gap-3 sm:gap-4 md:gap-6 ..."
```
And hide the pipe separator on small screens too (already `hidden md:inline`, no change needed there).

### File 2: `src/components/pratibimb/PratibimbStats.tsx`
- Change capability item container from `text-center` to `text-center md:text-center` but on mobile use `text-left` with a horizontal layout:
  - On mobile: `flex items-start gap-3 text-left` (icon on left, text on right)
  - On desktop: keep the current vertical centered layout
- Add `pr-16 md:pr-0` to the board tags flex container

### File 3: `src/components/pratibimb/PratibimbCTA.tsx`
- Add `px-6 md:px-4` to the subtitle text to ensure it does not get clipped by the FAB

---

## What This Does NOT Fix
- Dashboard sub-pages have their own mobile issues (separate scope)
- The feedback FAB itself is a global component already addressed in the previous fix round
- Individual feature tab cards within PratibimbFeatures look acceptable on mobile

## Scope
4 targeted edits across 3 files. All changes are CSS-only (Tailwind classes), no logic changes.

