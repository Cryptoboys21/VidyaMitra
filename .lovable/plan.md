

# Fix Platform Dropdown: Create Dedicated "For Students" and "For Parents" Pages

## The Problem

In `Navigation.tsx` lines 50-51, both "For Students" and "For Parents" link to `/features`:

```
{ href: "/features" }  // For Students
{ href: "/features" }  // For Parents
```

There are no `/for-students` or `/for-parents` routes in the app. "For Institutions" correctly links to `/pratibimb` (which has its own dedicated page). Students and Parents need the same treatment.

---

## The Solution

Create two new dedicated landing pages -- `/for-students` and `/for-parents` -- each tailored to that audience's pain points, and wire them into the router and navigation.

---

## What Gets Created

### 1. New Page: `src/pages/ForStudents.tsx`

A dedicated student-focused landing page highlighting:

- **Hero**: "AI That Teaches You, Never Answers For You" -- emphasizing mastery-based learning
- **Pain Points**: "Watched 100 YouTube videos but still failed the exam?" / "ChatGPT gives answers but you learn nothing"
- **Key Features** (with CSS mockups from the existing Features page style):
  - Mastery-gated progression (locked topics until proven understanding)
  - Socratic hint system (3 progressive hints, never direct answers)
  - Learning DNA (your unique behavioral learning profile)
  - 28+ subject-specific AI tutors (not generic chatbots)
  - Adaptive roadmap and spaced repetition
  - EduCoins rewards for genuine progress
- **CTA**: "Start Learning Free" linking to `/auth`
- Uses existing `Navigation`, `Footer`, and `CTA` components for consistency

### 2. New Page: `src/pages/ForParents.tsx`

A dedicated parent-focused landing page highlighting:

- **Hero**: "Finally Know If Your Child Is Actually Learning" -- emphasizing accountability and verified outcomes
- **Pain Points**: "Paying for tutoring but no idea if it works?" / "Your child says they studied but grades say otherwise"
- **Key Features** (with CSS mockups):
  - Daily verified reports (study time, topics covered, scores)
  - Integrity monitoring (tab switch detection, paste tracking, focus loss flags)
  - Grade predictions based on real engagement data
  - Mastery analytics (what your child actually understands vs. what they skipped)
  - Learning DNA insights (how your child learns best)
  - Comparison with class/board averages
- **CTA**: "Start Free -- See Your Child's First Report" linking to `/auth`
- Uses existing `Navigation`, `Footer`, and `CTA` components

---

## What Gets Modified

### 3. `src/App.tsx` -- Add two new routes

Add:
```
<Route path="/for-students" element={<ForStudents />} />
<Route path="/for-parents" element={<ForParents />} />
```

### 4. `src/components/landing/Navigation.tsx` -- Fix the links

Change line 50-51 from:
```
{ href: "/features" }  // For Students
{ href: "/features" }  // For Parents
```
To:
```
{ href: "/for-students" }  // For Students
{ href: "/for-parents" }   // For Parents
```

### 5. `src/components/shared/Footer.tsx` -- Update product links

If the footer has "For Students" / "For Parents" links, update them to point to the new routes instead of `/features`.

---

## Technical Details

- Both new pages are **static React components** -- no database queries, no edge functions, no new dependencies
- They reuse existing UI components (Card, Button, Progress, icons from lucide-react)
- CSS mockup illustrations follow the same pattern already used in `Features.tsx` (the topic-unlock mockup, chat mockup, parent dashboard mockup)
- SEOHead component used for proper meta tags on each page
- No changes to any existing logic, algorithms, dashboards, or backend

