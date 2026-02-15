

# Fix: How It Works Page — 3 Verified UI Issues

## Issues Found (Verified from Live Screenshots)

### Issue 1: "Learn with AI" Brain Icon Invisible in Light Mode
**Location:** Mastery Learning Cycle, Step 2 (line 333-339)
**Root Cause:** `text-secondary` on the Brain icon and `bg-secondary/10` on its circle. In light mode, `--secondary` is `220 14% 96%` (basically white). A white icon on a nearly-white circle = invisible.
**Verified:** Screenshot clearly shows the Brain icon is completely invisible while Lock, CheckCircle2, and Trophy icons are all visible because they use `text-muted-foreground`, `text-accent`, and `text-primary` respectively.

**Fix:** Change the "Learn with AI" step to use `text-primary` and `bg-primary/10` instead of secondary colors. Primary is purple — always visible in both modes.

### Issue 2: "For Students" Card — Icons and Background Invisible  
**Location:** Built for Everyone section (lines 418-438)
**Root Cause:** Same secondary color problem. The card uses `bg-secondary/10` (invisible), the GraduationCap icon (line 421) uses `text-secondary` (invisible), and all 5 bullet-point icons (line 428) use `text-secondary` (invisible). The button also uses `text-secondary` (line 434) making it nearly invisible.
**Verified:** Screenshot shows the Students card has no visible background, no visible icons, and barely visible button compared to the Parents (purple) and Teachers (accent) cards.

**Fix:** Change all secondary color references in the Students card to use a visible color. Use `text-violet-600 dark:text-violet-400` for icons and `bg-violet-50 dark:bg-violet-950/30` for backgrounds — this ensures strong visibility in both themes while keeping the Students card visually distinct from the Parents (primary/purple) card.

### Issue 3: 4-Step Journey Section — User Wants More Visual Impact
**Location:** Lines 178-227
**Current State:** Plain text cards with step numbers, description, and a small monospace "visual" text block. Functional but flat.
**User Request:** "Something more attractive with computer and mobile mockups and show it with animation"

**Fix:** Redesign each step card to include a CSS-based device mockup illustration:
- Step 01 (Upload Index): A phone frame with a camera icon and "scanning" animation (pulsing lines)
- Step 02 (AI Timeline): A laptop frame showing a calendar/timeline visualization
- Step 03 (Learn-Test-Unlock): A tablet frame showing chat bubbles with a progress bar
- Step 04 (Parent Dashboard): A laptop frame showing a bar chart dashboard

These are pure CSS/div-based mockups (no images needed). Each card gets a staggered entrance animation using framer-motion that's already imported. The mockups sit at the top of each card replacing the current gradient icon circle.

### Issue 4: CTA Badge "Cutting Behind Background"
**Location:** Line 125 — the section wrapper has `overflow-hidden`
**Root Cause:** The `overflow-hidden` on the parent section can clip content that extends beyond its bounds in certain viewport sizes or when decorative blur elements overlap. The badge at the top sits inside this container.

**Fix:** Remove `overflow-hidden` from the section. The decorative blur circles (lines 126-127) can use `pointer-events-none` and be contained via `overflow-hidden` on individual decorative containers instead, preventing any clipping of actual content.

## Technical Changes

### File: `src/pages/HowItWorks.tsx`

1. **Line 125:** Remove `overflow-hidden` from section, add it only to a decorative wrapper div
2. **Lines 333-339:** Change `bg-secondary/10` to `bg-primary/10`, `border-secondary/30` to `border-primary/30`, `text-secondary` to `text-primary` for Learn with AI step
3. **Lines 178-227:** Redesign 4-step cards with CSS device mockups (phone/laptop/tablet frames using divs and borders) and enhanced framer-motion animations (scale + fade + stagger)
4. **Lines 418-438:** Replace all `secondary` color references in Students card:
   - Card: `bg-secondary/10 border-secondary/20` to visible violet shades
   - Icon: `text-secondary` to visible violet  
   - Bullet icons: `text-secondary` to visible violet
   - Button: `text-secondary border-secondary/30` to visible violet

## What This Does NOT Change
- No translation file changes
- No backend/database changes  
- No new dependencies (uses existing framer-motion and CSS only)
- No changes to other pages or components

