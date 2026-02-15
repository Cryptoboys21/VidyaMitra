

# Add Complete Multilingual Translation for Pratibimb Page

## Problem (Verified)

The entire Pratibimb page (`/pratibimb`) has **zero translation support**. Every string across all 7 components is hardcoded in English. The translation file (`src/lib/translations.ts`) has no `pratibimb` key in any of the 15 languages. When a user switches language, the Pratibimb page stays fully in English.

## Scope of Work

**7 components** need translation, containing approximately **120+ unique translatable strings**:

1. **PratibimbHero** (18 strings): badge, heading, subheading, button labels, feature strip items, mockup labels
2. **PratibimbStats** (9 strings): 4 capability labels + descriptions, "Supports:" label
3. **PratibimbPainPoints** (16 strings): section heading, subtitle, timeline column titles/subtitles, 10 timeline items
4. **PratibimbFeatures** (40+ strings): section heading, subtitle, 4 persona tabs (label, mockup title), 16 feature cards (title + description each), plus mockup labels
5. **PratibimbForWhom** (14 strings): section heading, subtitle, 4 institute type cards (title, description, highlight)
6. **PratibimbHowItWorks** (16 strings): section heading, subtitle, 5 steps (title, time, description), total time callout
7. **PratibimbCTA** (8 strings): heading, subtitle, button text, 5 trust badges

## Solution

### Step 1: Add `pratibimb` translation keys to English (`en`) in `translations.ts`

Add a new `pratibimb` object under the `en` language with organized sub-keys:

```
pratibimb: {
  hero: { badge, title, titleHighlight, subtitle, ctaPrimary, ctaSecondary, trustLine, 
          mockupTitle, students, classes, avgScore, classNames, submitted, aiGrading,
          stripItems: [...] },
  stats: { supports, capabilities: [{label, description}, ...] },
  painPoints: { title, titleWithout, titleVs, titleWith, subtitle,
                withoutTitle, withoutSubtitle, withTitle, withSubtitle,
                without: [{time, text}, ...], with: [{time, text}, ...] },
  features: { title, titleHighlight, subtitle, 
              personas: { principals: {label, mockupTitle, features: [...]}, 
                          teachers: {...}, parents: {...}, students: {...} },
              mockupLabels: { classPerformance, atRisk, topPerforming, aiGradedSubmissions,
                             review, gradingComplete, dailyReport, today, homework, 
                             streak, keepGoing, eduCoins, earnedThisMonth, 
                             next, overallMastery, acrossAllSubjects } },
  forWhom: { title, titleHighlight, subtitle, 
             types: [{title, description, highlight}, ...] },
  howItWorks: { title, titleHighlight, subtitle, totalTime, totalTimeValue,
                steps: [{title, time, description}, ...] },
  cta: { title, titleHighlight, subtitle, button, 
         badges: [...] }
}
```

### Step 2: Add translations for all 14 non-English languages

For each language (hi, mr, ta, te, bn, gu, kn, ml, pa, es, fr, de, zh, ar), add the complete `pratibimb` object with properly translated strings. Board names (CBSE, ICSE, IB, IGCSE, JEE, NEET, UPSC) and proper nouns stay untranslated. Technical terms like "Learning DNA", "EduCoins", and "Pratibimb" remain in English/original form with native script explanations where natural.

### Step 3: Update all 7 components to use `useTranslation`

Each component will:
1. Import `useTranslation` hook
2. Call `const { t } = useTranslation();`
3. Replace every hardcoded English string with `t('pratibimb.section.key')`

For array-based data (timeline items, feature cards, steps), the pattern will be:

```typescript
// Before (hardcoded):
const steps = [
  { title: "Register", time: "2 min", description: "Sign up as..." },
  ...
];

// After (translated):
const steps = [
  { icon: Building2, step: "1", 
    title: t('pratibimb.howItWorks.steps.0.title'), 
    time: t('pratibimb.howItWorks.steps.0.time'),
    description: t('pratibimb.howItWorks.steps.0.description') },
  ...
];
```

## Files Changed

| File | Change |
|------|--------|
| `src/lib/translations.ts` | Add `pratibimb` key to all 15 language objects (~120 keys x 15 languages) |
| `src/components/pratibimb/PratibimbHero.tsx` | Replace 18 hardcoded strings with `t()` calls |
| `src/components/pratibimb/PratibimbStats.tsx` | Replace 9 hardcoded strings with `t()` calls |
| `src/components/pratibimb/PratibimbPainPoints.tsx` | Replace 16 hardcoded strings with `t()` calls |
| `src/components/pratibimb/PratibimbFeatures.tsx` | Replace 40+ hardcoded strings with `t()` calls |
| `src/components/pratibimb/PratibimbForWhom.tsx` | Replace 14 hardcoded strings with `t()` calls |
| `src/components/pratibimb/PratibimbHowItWorks.tsx` | Replace 16 hardcoded strings with `t()` calls |
| `src/components/pratibimb/PratibimbCTA.tsx` | Replace 8 hardcoded strings with `t()` calls |

## What This Does NOT Change

- No backend/database changes
- No new dependencies
- No layout or styling changes
- No changes to any non-Pratibimb components
- Board names (CBSE, ICSE, etc.) remain untranslated as they are proper nouns

## Technical Notes

- The `useTranslation` hook already supports nested key access via dot notation (e.g., `t('pratibimb.hero.title')`)
- Array items will be accessed via numeric index keys (e.g., `t('pratibimb.howItWorks.steps.0.title')`)  
- Fallback chain: selected language -> English -> raw key (already built into the hook)
- The translations file is already ~6000 lines; this will add approximately 2000-2500 more lines across all 15 languages

