

# Fix: Animate Session Messages One-by-One on Scroll

## Current Problem
The "What Happens Inside a Session" section (lines 460-489) renders all 6 chat messages at once — completely static. The user wants them to appear one by one as they scroll into view, creating a live conversation effect.

## Solution
Use framer-motion's `useInView` hook combined with state-driven staggered reveals. This avoids the previous `whileInView` + `initial={{ opacity: 0 }}` cascading collapse bug because we'll use a single sentinel element to trigger the animation, and messages will have a definite height (not collapsed).

### How It Works
1. A single `useRef` is attached to the session container
2. `useInView` detects when the container scrolls into the viewport (with `once: true` so it only fires once)
3. When triggered, messages appear one by one with staggered delays (0.4s between each)
4. Each message fades in + slides up using framer-motion's `animate` prop controlled by the `inView` boolean
5. Messages that haven't appeared yet have `opacity: 0` but retain their full height via `visibility: hidden` pattern (preventing layout collapse)

### Why This Won't Break (Unlike Previous whileInView Approach)
- Only ONE intersection observer on the parent container, not per-element
- Messages use `animate` controlled by React state, not `whileInView`
- The container itself is always visible (opacity: 1) — only child messages animate
- `once: true` means it fires even if the element is already in view on load

## Technical Changes

### File: `src/pages/HowItWorks.tsx`

**1. Add import (line 7):**
- Add `useInView` from `framer-motion` to the existing import
- Add `useRef` from `react`

**2. Inside the `HowItWorks` component (after line 359):**
- Add: `const sessionRef = useRef(null);`
- Add: `const sessionInView = useInView(sessionRef, { once: true, margin: "-100px" });`
  - The `-100px` margin means animation triggers when the section is 100px into the viewport, giving a natural "scroll into" feel

**3. Replace the session messages rendering (lines 460-489):**
- Attach `ref={sessionRef}` to the `div` with `className="space-y-4"`
- Wrap each message in `motion.div` with:
  - `initial={{ opacity: 0, y: 20 }}`
  - `animate={sessionInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}`
  - `transition={{ delay: i * 0.5, duration: 0.4, ease: "easeOut" }}`
- This creates a typewriter-like conversation effect: message 1 appears, then 0.5s later message 2, etc.

**4. No other sections affected.** Only the 6 `sessionSteps` messages get this treatment.

## Expected Result
- User scrolls to "What Happens Inside a Session"
- Student message 1 fades in and slides up
- 0.5s later, AI response fades in
- 0.5s later, Student reply fades in
- ...continues until all 6 messages are visible
- Once triggered, messages stay visible permanently (won't re-animate)

## What This Does NOT Change
- No translation changes
- No backend changes
- No new dependencies (useInView is already part of framer-motion)
- No changes to any other section on the page

