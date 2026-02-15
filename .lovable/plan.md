

# Fix: Marathi Text Overlap in Pratibimb Hero Header

## Problem
The hero heading in `PratibimbHero.tsx` (line 110) uses `leading-tight` which sets `line-height: 1.25`. Marathi (Devanagari) script has taller characters with prominent top bars and descenders. When the long Marathi title wraps across lines at large font sizes (text-4xl to text-6xl), the lines visually collide.

English title: "Your Entire Institute," + "Mirrored Digitally" -- fits in fewer lines
Marathi title: "तुमचे संपूर्ण संस्थान," + "डिजिटल रूपात प्रतिबिंबित" -- wraps more, lines overlap

## Fix

**File: `src/components/pratibimb/PratibimbHero.tsx`**, line 110

Change `leading-tight` to `leading-snug` on the h1 element.

- `leading-tight` = line-height 1.25 (too cramped for Devanagari at large sizes)
- `leading-snug` = line-height 1.375 (enough breathing room without looking too spaced out)

This is a single CSS class change. It affects all languages equally but only matters visually for scripts like Devanagari (Hindi, Marathi) that need slightly more vertical space.

## What Changes
- One class name change on one line in one file
- No translation changes
- No layout restructuring
- Works for all languages -- English still looks tight and clean at 1.375 line-height

