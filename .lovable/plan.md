

# Mobile View Fix Plan

## Issues Found (Verified via Screenshots)

### 1. Cookie Consent Banner - Long Text Overflow
**Problem**: The translation key `cookies.description` still contains the old verbose paragraph ("We use essential cookies to make our site work. We'd also like to set analytics cookies..."). On mobile, this long text breaks the slim bar layout, making it wrap into a tall block instead of a compact one-liner.
**Fix**: Shorten the translation text to "We use cookies to improve your experience." and change `accept` from "Accept All" to "Accept".

### 2. Feedback Button Overlaps Footer Content
**Problem**: The floating feedback button (`fixed bottom-6 right-6`) sits on top of the footer's bottom row, obscuring "Become an Expert" link and copyright text on mobile.
**Fix**: Add bottom padding/margin to the footer's bottom section on mobile so content doesn't sit behind the FAB. Also reduce the FAB size slightly on mobile.

### 3. Footer Bottom Row Wraps Poorly
**Problem**: The copyright and links row (`flex-col sm:flex-row`) works, but the links "Earn EduCoins" and "Become an Expert" are cut off by the feedback button on the right.
**Fix**: Add `pb-20` (extra bottom padding) to the footer container on mobile to ensure the FAB doesn't cover content, and center the bottom links on mobile.

### 4. Hero Stats Text Truncation
**Problem**: The stats grid at the bottom of the hero shows "Improvem..." truncated on the 92% stat on small screens because the 2-column grid is tight.
**Fix**: Reduce font size of stat labels on mobile and ensure wrapping is allowed.

### 5. Dashboard Sidebar Mobile Animation
**Problem**: The mobile sidebar overlay uses `animate-slide-up` class which slides from bottom. For a left-side panel, it should slide from the left.
**Fix**: Use proper left-slide animation or the existing slide-in pattern.

### 6. LiveSocialProof Still Has Fake Data
**Problem**: `rating: 4.9` is still hardcoded at line 41 even though the display was changed. Also `countries: 15` is fake.
**Fix**: Remove the hardcoded values; the display already shows "Early Access" so just clean up the dead data.

---

## Technical Changes

### File 1: `src/lib/translations.ts` (lines ~621-627)
- Change `cookies.description` to `"We use cookies to improve your experience."`
- Change `cookies.accept` to `"Accept"`
- Do the same for Hindi and Marathi translation sections

### File 2: `src/components/shared/FeedbackButton.tsx` (line 75)
- Change `bottom-6 right-6 h-14 w-14` to `bottom-6 right-6 h-12 w-12 md:h-14 md:w-14` for slightly smaller button on mobile

### File 3: `src/components/shared/Footer.tsx` (line ~180)
- Add `pb-20 md:pb-0` to the footer's bottom section so content clears the FAB on mobile

### File 4: `src/components/landing/Hero.tsx` (line ~74)
- Change stat number size from `text-3xl md:text-4xl` to `text-2xl md:text-4xl` for better fit on small screens

### File 5: `src/components/landing/LiveSocialProof.tsx` (line 41)
- Change `rating: 4.9` to `rating: 0` to match the "Early Access" display intent (cleanup only)

### File 6: `src/components/dashboard/DashboardLayout.tsx` (line ~193)
- Fix the mobile sidebar animation class from `animate-slide-up` to a proper left-slide animation

### File 7: `src/components/landing/LiveSocialProof.tsx` (line 95)
- Fix the "live activity" text that says "0 students learning right now" when activeStudents is low - show a static message instead

---

## What This Does NOT Fix (Honest Assessment)
- Individual dashboard sub-pages (StudentDashboard, TutorChat, etc.) likely have their own mobile issues but need separate per-component audits
- The demo page redirects to auth on mobile - this is a routing/auth issue, not a layout issue
- Complex pages like pricing cards, feature showcase sections may need additional responsive tweaks identified through further testing

## Estimated Impact
These 7 file changes fix the most visible mobile issues on the landing page, footer, and dashboard shell. Further mobile QA should be done page-by-page after these foundational fixes.

