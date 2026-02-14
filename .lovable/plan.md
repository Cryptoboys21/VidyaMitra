

# Redesign: How It Works Page — Comprehensive & Attractive

## Current State (What's Wrong)

The page currently has only 3 sections:
1. Four step cards (Upload Index, AI Timeline, Learn-Test-Unlock, Parent Dashboard)
2. A "Learn -> Test -> Unlock" cycle diagram (4 small cards)
3. A bottom CTA card + pricing button

**Problems:**
- Too sparse — barely explains the platform
- Missing critical differentiators (Socratic method, no-answer policy, Learning DNA, EduCoins, mastery tests)
- No visual storytelling — all sections look the same (cards in a grid)
- No "for whom" clarity (students, parents, teachers)
- The cycle diagram is visually weak — 4 plain cards with tiny text
- No sense of what the AI tutor actually does during a session
- Missing information about multi-language support, board coverage, subject range

## Proposed New Structure (7 Sections)

### Section 1: Hero (Enhanced)
Keep the existing PageHero but add a short animated stat bar below it:
- "28+ Subjects" | "All Indian Boards" | "10+ Languages" | "Class 6 to PhD"
- This immediately communicates platform scope

### Section 2: The 4-Step Journey (Redesigned)
Keep the existing 4 steps but make them visually stronger:
- Larger cards with numbered vertical timeline on mobile
- Each step gets a mini illustration area (CSS-based, no images) showing the input/output
- Add connecting arrows between steps on desktop
- Keep the existing translation keys — no translation changes needed

### Section 3: NEW — "What Happens Inside a Session" (Critical Missing Content)
A visual walkthrough showing what the AI tutor actually does:
- Step A: Student asks a question about Chapter 3, Topic 2
- Step B: AI gives a hint, not the answer (Socratic method)
- Step C: Student tries again, AI gives a progressive hint
- Step D: Student gets it right, mastery score updates
- Step E: If mastery reaches 70%+, next topic unlocks

This uses a chat-bubble mockup style — no real data, just CSS illustrations showing the conversation flow. This is the #1 thing parents and students want to understand.

### Section 4: The Learn-Test-Unlock Cycle (Redesigned)
Replace the 4 plain cards with a circular/flow diagram:
- Locked -> Learn with AI -> Take Mastery Test -> Pass (70%+) -> Unlock Next
- Failed path: -> More Practice -> Retry Test
- Use connecting arrows and color progression
- Add a note: "No shortcuts. No skipping. Real understanding required."

### Section 5: NEW — "Who Benefits and How"
Three-column layout for the three user types:
- **Students**: Personalized pace, textbook-aligned, progressive hints, EduCoins rewards
- **Parents**: Daily reports, full visibility, no more guessing, grade predictions
- **Teachers/Schools**: Pratibimb integration, homework management, class analytics

Each column has 4-5 bullet points with icons. Links to relevant pages (Demo, Pratibimb).

### Section 6: NEW — "Platform Capabilities" 
A grid of capability badges showing the breadth of the platform:
- 28+ AI Subject Tutors
- Works with CBSE, ICSE, State Boards
- 10+ Indian Languages
- Learning DNA Analytics
- Spaced Repetition
- Adaptive Roadmaps
- Mastery-Based Progression
- EduCoins Reward System
- UPSC/Competitive Exam Prep
- Parent Daily Reports

This is a compact grid — no heavy cards, just icon + label + 1-line description.

### Section 7: CTA (Keep Existing)
The existing CTA component works well. Keep it.

## Technical Approach

### Files Changed
| File | Change |
|---|---|
| `src/pages/HowItWorks.tsx` | Complete rewrite — new sections using existing UI components (Card, motion, icons) |

### No New Files Needed
All new sections will be inline in HowItWorks.tsx using existing components (Card, motion from framer-motion, lucide icons). No new components needed since this is a single page.

### No Translation Changes
All new content will be hardcoded in English first (matching the pattern used in Features.tsx comparison table which also uses hardcoded strings). The existing translated content (4 steps, cycle) will still use the `t()` function.

### No Backend Changes
This is purely a frontend redesign. No database, no edge functions, no new dependencies.

### Dependencies
No new packages. Uses existing: framer-motion, lucide-react, Card, Button from the UI library.

## What This Does NOT Do
- Does not change any other page
- Does not add fake testimonials or fabricated statistics (per Pratibimb policy)
- Does not change the navigation structure
- Does not affect any dashboard functionality
