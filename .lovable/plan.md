

# Fix: How It Works Page — UI Issues (All 4 Bugs + Full Polish)

## Issues Found (Verified from Code + Screenshots)

### Issue 1: Hero Badge Invisible in Light Mode
**Line 137:** `badgeColor="bg-secondary/10 text-secondary"` -- The `text-secondary` color is too faint in light mode (it's a muted color). The badge "From Index Photo to Learning in 5 Minutes" becomes nearly invisible against the white background.

**Fix:** Change badge color to use `text-primary` and `bg-primary/10` which has strong contrast in both dark and light modes.

### Issue 2: 4-Step Journey Arrows Cut Off
**Lines 215-221:** The arrow circles are positioned with `absolute -right-3` which places them partially outside the card. Combined with the card having `overflow-hidden` (line 189), the arrow gets clipped.

**Fix:** Remove `overflow-hidden` from the card. Move the gradient overlay approach to use a separate inner div for the overflow-hidden content, keeping the arrow outside the card boundary. Also increase the z-index.

### Issue 3: Mastery Learning Cycle Section is Messy
**Lines 317-385:** The layout uses `grid-cols-1 md:grid-cols-4` but has 7 children (4 circles + 3 arrow separators). This makes the grid look uneven because arrows and circles don't align to the 4-column grid properly. The result split (pass/fail) at the end also cramps two boxes into one grid cell.

**Fix:** Redesign as a clean horizontal flow using flexbox instead of grid. Use a step-by-step linear layout with:
- 4 main step circles connected by styled arrows
- Below the last step, show the pass/fail branch as two distinct outcome cards
- On mobile, stack vertically with down arrows
- Add color progression (gray -> blue -> purple -> green/red) for visual clarity

### Issue 4: Student Card Background Not Visible
**Line 421:** `bg-secondary/5` -- The 5% opacity is too low to be visible in light mode. The card looks like it has no background, making it look "off" compared to the Parents and Teachers cards.

**Fix:** Increase opacity to `bg-secondary/10` and add a subtle inner border or stronger background to match the visual weight of the other two cards.

### Bonus Issue 5: Consistency Check on All Cards
The Parents card uses `bg-primary/5` (line 451) and Teachers card uses `bg-accent/5` (line 481) -- all three suffer from the same low-opacity issue in light mode. Fix all three together.

## Technical Changes

### File: `src/pages/HowItWorks.tsx`

**Change 1 - Badge color (line 137):**
- From: `badgeColor="bg-secondary/10 text-secondary"`
- To: `badgeColor="bg-primary/10 text-primary"`

**Change 2 - Card overflow + arrow fix (line 189, 215-221):**
- Remove `overflow-hidden` from Card className
- Move gradient overlay div to clip within its own bounds
- Change arrow position from `-right-3` to `-right-5` to ensure it sits cleanly between cards
- Add `bg-card` (solid) instead of `bg-background` for the arrow circle to ensure visibility in both themes

**Change 3 - Mastery cycle redesign (lines 309-395):**
- Replace `grid grid-cols-1 md:grid-cols-4` with a flexbox-based linear flow
- Use `flex flex-col md:flex-row items-center justify-center gap-4` for the main steps
- Each step is a circle + label unit
- Arrows connect them horizontally on desktop, vertically on mobile
- Pass/Fail outcome rendered as two cards below the last step, centered with a branching visual

**Change 4 - Card backgrounds (lines 421, 451, 481):**
- Student: `bg-secondary/5` -> `bg-secondary/10`
- Parents: `bg-primary/5` -> `bg-primary/10`
- Teachers: `bg-accent/5` -> `bg-accent/10`

## What This Does NOT Change
- No translation file changes
- No backend changes
- No new dependencies
- No changes to other pages

