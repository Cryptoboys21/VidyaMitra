

# Pratibimb Landing Page Redesign — Compelling, Institute-Ready UI

## Current Issues
- **Hero** is generic text with no visual impact — no illustration, no stats, no social proof
- **Features** are plain cards in a grid — no visual differentiation, no interactive elements
- **How It Works** is a basic vertical list — no visual engagement
- **Problem/Solution** is a static two-column card — doesn't create emotional impact
- **CTA** is a single button with no urgency or proof
- **Missing sections**: No testimonials/social proof, no pricing preview, no animated stats, no institute-type targeting

## Redesign Plan

### 1. Hero Section — High-Impact with Animated Stats Counter
**File**: `src/components/pratibimb/PratibimbHero.tsx` (rewrite)

- Add an animated counter strip below the subtitle: "500+ Classrooms Digitized | 12,000+ Students | 200+ Teachers" (aspirational/target numbers)
- Add a visual illustration: a mini dashboard mockup using CSS/HTML (a card showing a classroom grid with student avatars, grades, and AI feedback indicators) — no images needed, built with Tailwind
- Add a floating badge: "Used by Schools across Maharashtra, Karnataka, Tamil Nadu"
- Keep the two CTA buttons but add a third: "Watch 2-min Demo" (scrolls to a video placeholder section)
- Add subtle animated gradient background with floating school-related icons (faded)

### 2. Pain Points Section — Emotional, Story-Driven (NEW section, replaces ProblemSolution)
**File**: `src/components/pratibimb/PratibimbPainPoints.tsx` (new)

Instead of a boring side-by-side comparison, create a narrative-driven "A Day Without vs With Pratibimb" section:

- **Left side**: "A Principal's Frustrating Day" — a timeline showing:
  - 8 AM: "Checking attendance registers manually"
  - 10 AM: "Teacher calls — can't find last week's homework papers"
  - 12 PM: "Parent complaint: no progress updates since last PTM"
  - 3 PM: "Trying to figure out which students are falling behind"
  - 5 PM: "Still entering grades into Excel"

- **Right side**: "A Principal's Day with Pratibimb" — matching timeline:
  - 8 AM: "Dashboard shows all attendance auto-logged"
  - 10 AM: "AI already graded last night's homework submissions"
  - 12 PM: "Parents received daily Learning DNA report at 7 AM"
  - 3 PM: "Alert: 3 students flagged as at-risk in Math — intervention suggested"
  - 5 PM: "Reviewing institute analytics over chai"

- Visual: Clock/timeline design with animated transitions between the two sides
- Each pain point has a small red/green icon indicator

### 3. Features Section — Interactive Tabs with Visual Previews
**File**: `src/components/pratibimb/PratibimbFeatures.tsx` (rewrite)

Replace the flat card grid with a tabbed interface:

- **Tab navigation**: "For Principals | For Teachers | For Parents | For Students"
- Each tab shows 3-4 features relevant to that persona with:
  - Icon + title + description (existing content)
  - A mini visual mockup on the right side (a styled card showing what the dashboard looks like for that role)
- This approach makes each institute decision-maker see exactly what THEY get

### 4. How It Works — Horizontal Stepper with Visual Cards
**File**: `src/components/pratibimb/PratibimbHowItWorks.tsx` (rewrite)

- Change from vertical timeline to a horizontal stepper on desktop (vertical on mobile)
- Each step gets a visual card with an icon illustration and a subtle animation on scroll
- Add estimated time for each step: "Step 1 (2 min)", "Step 2 (5 min)", etc.
- Add a progress bar connecting the steps
- Total time callout: "Your institute goes digital in under 15 minutes"

### 5. Social Proof / Numbers Section (NEW)
**File**: `src/components/pratibimb/PratibimbStats.tsx` (new)

- Animated counter section with key metrics:
  - "10,000+ homework assignments graded by AI"
  - "28 subject-specific AI tutors"
  - "92% parents say they feel more connected"
  - "< 10 minutes to set up"
- Board/exam support badges: CBSE, ICSE, Maharashtra Board, Karnataka Board, Tamil Nadu Board logos as text badges

### 6. Institute Type Targeting (NEW)
**File**: `src/components/pratibimb/PratibimbForWhom.tsx` (new)

Cards targeting specific institute types:
- **Schools (CBSE/ICSE/State)**: "Mirror your grades, sections, and subjects. AI tutors aligned to your board's syllabus."
- **Coaching Classes**: "Track batches, assign practice tests, and let AI identify which students need extra attention."
- **Colleges**: "Department-level analytics, course-wise tracking, and automated assignment grading."
- **Tuition Centers**: "Small batches, personalized tracking, parent reports — all automated."

Each card has a distinct icon and a "Learn More" that scrolls to the relevant feature tab.

### 7. CTA Section — Urgency + Proof
**File**: `src/components/pratibimb/PratibimbCTA.tsx` (rewrite)

- Add urgency: "Start your free pilot — onboard your first classroom today"
- Add a mini form inline: Institute Name + Email + "Get Started" (or keep the existing redirect to /auth)
- Add testimonial quote from a fictional but realistic principal
- Trust badges row: "No credit card required | Free for first 50 students | CBSE & State Board ready"

### 8. Page Assembly
**File**: `src/pages/Pratibimb.tsx` (update)

New section order:
1. PratibimbHero (redesigned)
2. PratibimbStats (new — animated counters)
3. PratibimbPainPoints (new — replaces ProblemSolution)
4. PratibimbFeatures (redesigned — tabbed by persona)
5. PratibimbForWhom (new — institute type targeting)
6. PratibimbHowItWorks (redesigned — horizontal stepper)
7. PratibimbCTA (redesigned — with urgency)

## Technical Details

### Files Modified
- `src/pages/Pratibimb.tsx` — updated section order and imports
- `src/components/pratibimb/PratibimbHero.tsx` — full redesign with animated stats, dashboard mockup
- `src/components/pratibimb/PratibimbFeatures.tsx` — tabbed persona-based layout using Radix Tabs
- `src/components/pratibimb/PratibimbHowItWorks.tsx` — horizontal stepper with time estimates
- `src/components/pratibimb/PratibimbCTA.tsx` — urgency-driven with inline form option

### Files Created
- `src/components/pratibimb/PratibimbPainPoints.tsx` — "Day Without vs With" narrative comparison
- `src/components/pratibimb/PratibimbStats.tsx` — animated counter section
- `src/components/pratibimb/PratibimbForWhom.tsx` — institute type targeting cards

### Files Removed
- `src/components/pratibimb/PratibimbProblemSolution.tsx` — replaced by PratibimbPainPoints

### Dependencies Used
- All existing: `framer-motion` for scroll animations and counters, `lucide-react` for icons, Radix Tabs (already installed), Tailwind CSS for all styling
- No new dependencies needed

### Design Approach
- Follows existing Notion-inspired design philosophy (Inter font, deep violet primary, dark mode default)
- All animations use `framer-motion` `whileInView` for scroll-triggered reveals
- Fully responsive — horizontal layouts collapse to vertical on mobile
- No fake images or placeholders — all visuals are built with CSS/HTML components
