

# Fix: How It Works Page — All Content Invisible (Animation Bug)

## Root Cause (Verified)

All page content exists in the DOM (confirmed by extracting all headings), but every section uses framer-motion's `initial={{ opacity: 0 }}` combined with `whileInView` animations. This creates a cascading failure:

1. Elements start at opacity: 0
2. Opacity-0 elements collapse in layout flow (they occupy space but are invisible)  
3. Because the page appears short, the browser never scrolls far enough for Intersection Observer to trigger `whileInView`
4. Animations never fire, content stays permanently invisible

The 4-step cards, session walkthrough, mastery cycle, benefits section, capabilities grid, and bottom CTA are ALL present but invisible.

## Fix Strategy

**Replace ALL `whileInView` animations with a simpler, reliable approach:**
- Use CSS animations (`animate-fade-in` / `animate-fade-up` with `animationDelay`) instead of framer-motion's `whileInView` for section reveals
- Keep framer-motion ONLY for the small interactive animations inside mockups (the scanning lines, bar charts, progress bars) where `animate` prop is used (these work fine since they run immediately, not on scroll)
- This guarantees all content is visible on page load with staggered fade-in effects

**Additionally fix the mockup content:**
- The device mockups (PhoneMockup, TimelineMockup, ChatMockup, DashboardMockup) are too small and abstract — just thin colored lines inside tiny frames
- Replace with more descriptive, larger mockup illustrations that clearly represent each step:
  - Step 1 (Upload Index): Phone with a document/photo icon and visible text lines representing extracted chapters
  - Step 2 (AI Timeline): Laptop showing a clear calendar grid with colored blocks for study days
  - Step 3 (Learn-Test-Unlock): Tablet showing visible chat bubbles (student question + AI hint) with a progress bar
  - Step 4 (Parent Dashboard): Laptop showing bar chart with labeled axes and a percentage score

## Technical Changes

### File: `src/pages/HowItWorks.tsx`

1. **Remove all `motion.div` wrappers** that use `initial={{ opacity: 0 }}` + `whileInView` for section-level containers (lines 244, 251, 267, 285, 327, 346, 380, 392, 406, 484, 499, 528, 557, 590, 606, 623)
2. **Replace with regular `div` elements** using CSS animation classes: `className="animate-fade-in"` with inline `style={{ animationDelay: '0.Xs' }}` for stagger
3. **Keep `motion.div` ONLY** for the internal mockup animations (lines 117-125, 148-161, 169-180, 191-199) since those use `animate` prop (runs immediately) not `whileInView`
4. **Enlarge mockup components**: Increase dimensions and add more recognizable visual elements (text labels, icons, more contrast) so they look like actual device screens showing real app content
5. **Ensure every section has `opacity: 1` by default** — no content should depend on scroll-triggered animation to become visible

## What This Does NOT Change
- No translation file changes
- No backend/database changes
- No new dependencies
- The mastery cycle, benefits, and capabilities sections remain structurally the same — only the animation wrapper changes
