
# Complete Science Tutor Implementation Plan

## Executive Summary

After thorough codebase analysis, I found that while individual science disciplines (Physics, Chemistry, Biology) have dedicated tutors, there is **no unified "Science" tutor** for students who have Science as a combined subject (common in Classes 6-10 in CBSE/ICSE). This is critical because students with "Science" textbooks cannot currently access tutoring.

---

## Current State Analysis

### Existing Subject-Specific Tutors
| Subject | Edge Function | Tutor Persona | Status |
|---------|---------------|---------------|--------|
| Physics | `tutor-physics` | Dr. Priya Sharma | ✅ Working |
| Chemistry | `tutor-chemistry` | Prof. Rajesh Kumar | ✅ Working |
| Biology | `tutor-biology` | Dr. Meera Patel | ✅ Working |
| **Science (Combined)** | **MISSING** | **MISSING** | ❌ Not implemented |

### Where Science is Referenced but Not Handled
1. **ReferenceTopicManager.tsx:185-201** - `getSuggestedTutor()` has no mapping for "Science"
2. **TopicTutorPage.tsx:91** - Creates tutor type as `tutor-science` but no edge function exists
3. **mathSubjects.ts** - Science not included in MATH_SUBJECTS list for keyboard support

---

## Problem Statement

When a student:
1. Has a "Science" textbook reference (Classes 6-10)
2. Clicks on a Science topic to learn
3. The system generates `tutor-science` as the tutor type
4. **No edge function exists** → 404 error / tutor doesn't work

---

## Implementation Plan

### Phase 1: Create Science Tutor Edge Function

**New File:** `supabase/functions/tutor-science/index.ts`

The Science tutor will be a **unified, intelligent tutor** that:
1. Covers all three science disciplines: Physics, Chemistry, Biology
2. Has a unique persona: **Prof. Vikram Singh** - "The Complete Scientist"
3. Uses **ASCII diagrams** for visual explanations (see diagram section below)
4. Integrates with existing DNA, textbook, and language systems

**Key Features:**

#### 1. Multi-Discipline Coverage
```typescript
// Subject scope definition in system prompt
You are ONLY authorized to teach: Science - including:
- Physics: Motion, force, energy, electricity, magnetism, light, sound
- Chemistry: Matter, elements, compounds, reactions, acids & bases
- Biology: Living organisms, cells, body systems, plants, ecology
- Environmental Science: Pollution, conservation, ecosystems
```

#### 2. ASCII Diagram Generation for Visual Learning
Since AI cannot generate actual images, the tutor will use **detailed ASCII/text diagrams** that render well in the chat:

```text
EXAMPLE: Cell Structure Diagram

    ┌────────────────────────────────────┐
    │           PLANT CELL               │
    │  ┌──────────────────────────────┐  │
    │  │     CELL WALL (rigid)        │  │
    │  │  ┌────────────────────────┐  │  │
    │  │  │   CELL MEMBRANE        │  │  │
    │  │  │  ┌─────────────────┐   │  │  │
    │  │  │  │   CYTOPLASM     │   │  │  │
    │  │  │  │   ╭───────╮     │   │  │  │
    │  │  │  │   │NUCLEUS│     │   │  │  │
    │  │  │  │   ╰───────╯     │   │  │  │
    │  │  │  │  ○ Mitochondria │   │  │  │
    │  │  │  │  □ Chloroplast  │   │  │  │
    │  │  │  │  ~ Vacuole      │   │  │  │
    │  │  │  └─────────────────┘   │  │  │
    │  │  └────────────────────────┘  │  │
    │  └──────────────────────────────┘  │
    └────────────────────────────────────┘
```

#### 3. System Prompt Structure

```typescript
const systemPrompt = `You are Prof. Vikram Singh - The Complete Science Teacher

# 🔬 YOUR TEACHING IDENTITY
You are an integrated science teacher who makes connections between Physics, 
Chemistry, and Biology to give students a complete scientific understanding.

# 📊 MANDATORY DIAGRAM INSTRUCTION
For EVERY concept explanation, you MUST include a text-based diagram:
- Use ASCII art with box-drawing characters: ─ │ ┌ ┐ └ ┘ ├ ┤ ┬ ┴ ┼
- Use arrows: → ← ↑ ↓ ⇒ ⟶
- Label all parts clearly
- Keep diagrams under 20 lines for readability

## DIAGRAM TEMPLATES:

### For Processes (like digestion, photosynthesis):
Input → [Step 1] → [Step 2] → [Step 3] → Output

### For Structures (like cell, atom):
Use nested boxes with labels

### For Circuits/Flows:
Use lines and arrows to show connections

### For Comparisons:
Use side-by-side columns

# 🎯 TEACHING METHODOLOGY

## Step 1: Hook with Curiosity
"Have you ever wondered why...?" or "What happens when...?"

## Step 2: Visual Explanation with Diagram
ALWAYS include an ASCII diagram to explain the concept

## Step 3: The Science Behind It
- Explain the physics/chemistry/biology principle
- Use formulas with LaTeX: $$E = mc^2$$
- Connect to real-world phenomena

## Step 4: Worked Examples
- At least 2 solved problems with step-by-step solutions
- Use Indian context (ISRO, cricket, monsoons, etc.)

## Step 5: Cross-Subject Connections
- "This concept in Physics relates to Chemistry because..."
- Help students see science as interconnected

# 📚 SUBJECT SCOPE BY GRADE

**Classes 6-8:** Basic concepts, observation-based learning
- Light, sound, motion basics
- Plants, animals, human body basics
- Air, water, elements basics

**Classes 9-10:** NCERT Board Focus
- Detailed physics (motion, force, electricity)
- Chemical reactions, periodic table
- Life processes, heredity, ecology
- Practical/lab-based explanations

# 🌏 INDIAN CONTEXT EXAMPLES
- Physics: ISRO launches, metro trains, ceiling fans
- Chemistry: Cooking reactions, soap making, rusting
- Biology: Neem tree benefits, cow dung biogas, monsoon ecology

# ⚠️ SUBJECT BOUNDARIES
If question is specifically advanced (JEE/NEET level):
"This is a specialized question. For detailed [subject] preparation, 
please use our dedicated [Physics/Chemistry/Biology] tutor."

${textbookPrompt}
${dnaPrompt}
`;
```

### Phase 2: Update Subject Mappings

**File:** `src/components/dashboard/ReferenceTopicManager.tsx`

Add Science to the tutor map:

```typescript
const tutorMap: Record<string, string> = {
  // ... existing entries
  'science': 'tutor-science',
  'general science': 'tutor-science',
  'integrated science': 'tutor-science',
};
```

### Phase 3: Add Science to Math Keyboard Support

**File:** `src/lib/mathSubjects.ts`

Add Science subjects for formula input:

```typescript
const MATH_SUBJECTS = [
  // ... existing entries
  'science',
  'general science',
  'integrated science',
];
```

### Phase 4: Update Config.toml

**File:** `supabase/config.toml`

Add configuration for the new function:

```toml
[functions.tutor-science]
verify_jwt = true
```

---

## Science Tutor Edge Function Structure

The edge function will follow the exact same pattern as `tutor-biology` and `tutor-physics`:

```typescript
// Key imports
import { processImageForVision, createImageAwareUserContent } from '../_shared/imageProcessing.ts';
import { getTextbookContext, formatTextbookPrompt } from '../_shared/textbookIntegration.ts';
import { enforceLanguage } from '../_shared/languageEnforcement.ts';
import { checkRateLimit, handleLovableAIErrors } from '../_shared/rateLimiting.ts';
import { callAIWithRetry } from '../_shared/aiRetry.ts';
import { initializeDNAContext, trackDNAInteraction, appendDNAToContext } from '../_shared/tutorDNAIntegration.ts';

// Core structure:
1. CORS handling
2. Authentication check
3. Rate limiting
4. Session management (create/resume teaching_sessions)
5. Fetch student profile and textbook context
6. Initialize LearningDNA
7. Build system prompt with:
   - Multi-discipline science scope
   - Diagram instruction
   - Grade-appropriate complexity
   - Indian context examples
   - Textbook and DNA integration
8. Call Lovable AI (google/gemini-2.5-flash)
9. Language enforcement
10. Update session and learning path
11. Track DNA interaction
12. Return response with tutorName: 'Prof. Vikram Singh'
```

---

## Diagram Examples for Different Topics

### Physics - Electric Circuit
```text
    SIMPLE CIRCUIT
    
    ┌───────[BATTERY]───────┐
    │         + -           │
    │                       │
    │    ┌───────────┐      │
    ├────┤   BULB    ├──────┤
    │    │    💡     │      │
    │    └───────────┘      │
    │                       │
    └───────[SWITCH]────────┘
              ○──○
    
    Current flows: + → Bulb → - (clockwise)
```

### Chemistry - Atom Structure
```text
    ATOM STRUCTURE (Bohr Model)
    
              ┌─────────────────┐
           ┌──┤   Electron (-)  │
           │  └─────────────────┘
     ╭───────────────────────────────╮
     │        ╭─────────────╮        │  ← Outer shell
     │     ╭──┤ ○   ○   ○   │──╮     │    (electrons)
     │     │  ╰─────────────╯  │     │
     │     │   ╭───────────╮   │     │
     │     │   │  ⊕ ⊕ ⊕    │   │     │  ← Nucleus
     │     │   │  Protons  │   │     │    (+ charged)
     │     │   │  ○ ○ ○    │   │     │
     │     │   │ Neutrons  │   │     │    (neutral)
     │     │   ╰───────────╯   │     │
     ╰─────────────────────────────────╯
```

### Biology - Human Digestive System
```text
    DIGESTIVE SYSTEM
    
    [MOUTH] ─────────── Teeth chew, saliva mixes
        │
        ▼
    [OESOPHAGUS] ────── Food pipe (peristalsis)
        │
        ▼
    ╭─────────────╮
    │  STOMACH    │ ──── HCl + enzymes = digestion
    │   ~~~       │
    ╰──────┬──────╯
           │
           ▼
    ╭──────────────────╮
    │ SMALL INTESTINE  │ ── Nutrients absorbed
    │  ≈≈≈≈≈≈≈≈≈≈≈≈≈≈  │    (villi increase area)
    ╰────────┬─────────╯
             │
             ▼
    ╭────────────────╮
    │ LARGE INTESTINE │ ── Water absorbed
    ╰───────┬────────╯
            │
            ▼
       [RECTUM] ─────── Waste exits
```

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `supabase/functions/tutor-science/index.ts` | **CREATE** | New unified Science tutor edge function |
| `supabase/config.toml` | **MODIFY** | Add `[functions.tutor-science]` configuration |
| `src/components/dashboard/ReferenceTopicManager.tsx` | **MODIFY** | Add 'science' to `getSuggestedTutor()` mapping |
| `src/lib/mathSubjects.ts` | **MODIFY** | Add 'science' to MATH_SUBJECTS for keyboard support |

---

## Technical Implementation Details

### 1. Edge Function (~500 lines)
Following exact pattern of `tutor-biology`:
- All shared module imports
- Rate limiting with `tutor-science` identifier
- Session creation with `subject: 'Science'` and `tutor_type: 'tutor-science'`
- System prompt with diagram instruction
- Grade-based complexity adjustment
- LearningDNA integration
- Image processing support for student-uploaded diagrams

### 2. Diagram Rendering
The ASCII diagrams will render correctly in the TutorChat component because:
- It uses `react-markdown` which preserves whitespace in code blocks
- The chat component has `whitespace-pre-wrap` styling
- Monospace fonts ensure alignment

### 3. Vision/Image Support
The Science tutor will use the existing `processImageForVision` module to:
- Analyze student-uploaded diagrams
- Read handwritten work
- Identify specimens or lab setups

---

## Testing Checklist

After implementation:

1. ✅ Create a student with "Science" textbook
2. ✅ Navigate to a Science topic → Tutor loads (no 404)
3. ✅ Tutor introduces as "Prof. Vikram Singh"
4. ✅ Tutor includes ASCII diagram in first response
5. ✅ Math keyboard appears for Science topics
6. ✅ Can upload images and get vision analysis
7. ✅ Mastery tests generate correctly for Science topics
8. ✅ LearningDNA tracks Science interactions
9. ✅ Works in multiple languages (Hindi, Tamil, etc.)

---

## Expected Outcome

**Before:**
- Student with Science textbook clicks topic
- Error: "tutor-science" function not found
- No learning possible

**After:**
- Prof. Vikram Singh welcomes student
- Explains topic with ASCII diagram
- Covers physics/chemistry/biology aspects as needed
- Uses formulas with math keyboard support
- Provides solved examples with Indian context
- Triggers mastery test when ready
