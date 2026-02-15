

# Fix: Marathi Text Overlap in Pratibimb Hero — Definitive Solution

## Problem (Verified with Screenshot)

The `h1` heading in `PratibimbHero.tsx` currently uses `leading-normal` (line-height: 1.5). At `lg:text-6xl` (3.75rem / 60px font), this gives 90px per line. Devanagari script (Marathi) has tall characters with a continuous top bar (shirorekha) and prominent descenders. The Marathi title wraps to 3 lines and the lines visually collide.

Previous attempts:
- `leading-tight` (1.25) -- overlaps badly
- `leading-snug` (1.375) -- still overlaps
- `leading-normal` (1.5) -- still overlaps (current state)

## Root Cause

Simple line-height adjustments alone are not sufficient at `text-6xl` for Devanagari. We need a two-part fix:

1. **Split the title and highlighted text onto separate block-level elements** so there is structural separation, not just line-height-based separation
2. **Add adequate spacing** between the two parts

## Solution

**File: `src/components/pratibimb/PratibimbHero.tsx`**, lines 110-113

Change the `h1` from rendering title + highlight inline (which causes wrapping collisions) to rendering the highlight as a `block` element with top margin:

```typescript
// Before:
<h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-normal">
  {t('pratibimb.hero.title')}{" "}
  <span className="text-primary">{t('pratibimb.hero.titleHighlight')}</span>
</h1>

// After:
<h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-relaxed">
  {t('pratibimb.hero.title')}
  <span className="block text-primary mt-1">
    {t('pratibimb.hero.titleHighlight')}
  </span>
</h1>
```

### What this does:

1. **`leading-relaxed`** (line-height: 1.625) -- provides more breathing room for the first part of the title if IT wraps (e.g., "तुमचे संपूर्ण संस्थान,")
2. **`block` on the span** -- forces the highlighted text ("डिजिटल रूपात प्रतिबिंबित" / "Mirrored Digitally") onto its own line, preventing it from wrapping mid-word alongside the title text
3. **`mt-1`** (0.25rem margin-top) -- adds explicit structural spacing between the two text blocks, guaranteeing no overlap regardless of script or font size

### Why this works for ALL languages:

- **English**: "Your Entire Institute," on line 1, "Mirrored Digitally" on line 2 -- clean and intentional
- **Marathi**: "तुमचे संपूर्ण संस्थान," on line 1, "डिजिटल रूपात प्रतिबिंबित" on line 2 -- structurally separated, no collision possible
- **Hindi / Tamil / other scripts**: Same structural separation applies

## What Changes

- One element restructure on 4 lines in one file
- No translation changes
- No new dependencies
- Visually cleaner for all languages (title and highlight are intentionally separated)

