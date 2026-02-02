

# Diagram Generation System - IMPLEMENTED ✅

## Status: COMPLETE

All science tutors now have the mandatory AI diagram generation instruction integrated.

## Changes Made (Feb 2, 2026):

1. **Created shared module**: `supabase/functions/_shared/diagramInstruction.ts`
   - Contains mandatory `[GENERATE_DIAGRAM:]` instruction with strict enforcement
   - Lists all topics that REQUIRE image generation (anatomy, cells, circuits, atoms)
   - Provides helper functions for topic detection

2. **Updated all science tutors**:
   - `tutor-biology` - Now includes diagram instruction for anatomy/cell topics
   - `tutor-physics` - Now includes diagram instruction for circuits/optics
   - `tutor-chemistry` - Now includes diagram instruction for atomic structures  
   - `tutor-science` - Strengthened instruction, ASCII marked as fallback only

3. **Key improvements**:
   - Instruction placed at TOP of system prompt (high priority)
   - ASCII diagrams explicitly marked as "fallback only"
   - Clear examples showing correct usage
   - Strict rules: "Do NOT use ASCII for anatomy"
Actual tutor response for "Gravitation":
"```
    ┌───────────────────────────────────┐
    │          UNIVERSAL GRAVITATION    │
    ...
```

The tutor used ASCII art instead of triggering image generation.

### Finding 2: Only `tutor-science` has the instruction - Other tutors missing

| Tutor | Has `[GENERATE_DIAGRAM:]` instruction? |
|-------|----------------------------------------|
| tutor-science | Yes (but weak instruction) |
| tutor-biology | **NO** |
| tutor-physics | **NO** |
| tutor-chemistry | **NO** |

### Finding 3: The instruction is too weak in tutor-science

Current instruction says:
> "For complex visual concepts... you CAN request an AI-generated image"

This makes it optional. The AI defaults to ASCII/Mermaid because those instructions are more prominent and detailed.

### Finding 4: Image generation DOES work when called directly

I tested the `generate-science-diagram` edge function directly:
- **Status**: 200 OK
- **Cached image exists**: Yes (1.5MB base64 PNG)
- **Caption**: "Here is the detailed biological diagram of a plant cell structure..."

The image generation pipeline is fully functional - the problem is the AI isn't triggering it.

---

## Root Cause

The AI model receives a system prompt that:
1. Heavily emphasizes ASCII diagrams (50+ lines of templates)
2. Mentions image generation as an optional alternative (10 lines)
3. Doesn't require image generation for any specific topic type
4. Other tutors (biology, physics, chemistry) have NO image generation capability at all

---

## Solution Architecture

### Phase 1: Create Shared Diagram Instruction Module

Create a reusable module that all science-related tutors can import:

**File:** `supabase/functions/_shared/diagramInstruction.ts`

This module will contain:
1. **MANDATORY image generation instruction** - Not optional
2. **Topic classification rules** - Which topics REQUIRE images vs ASCII
3. **Strict enforcement language** - Tell the AI it MUST use diagrams
4. **Fallback logic** - ASCII only when image generation fails

Key content:
```typescript
export const DIAGRAM_GENERATION_INSTRUCTION = `
# 📸 MANDATORY AI IMAGE GENERATION - HIGH PRIORITY

⚠️ CRITICAL: For the following topic types, you MUST use AI image generation:

## TOPICS THAT REQUIRE [GENERATE_DIAGRAM:]:
- Human body systems (digestive, circulatory, respiratory, nervous, skeletal)
- Cell structures (plant cell, animal cell, bacteria, virus)
- Organ anatomy (heart, brain, lungs, kidney, eye, ear)
- Molecular structures (DNA, proteins, enzymes)
- Ecosystem diagrams (food web, carbon cycle, water cycle)
- Circuit diagrams with multiple components
- Atomic/molecular structures (electron shells, bonds)
- Plant anatomy (root, stem, leaf cross-sections)
- Animal anatomy (fish, frog, earthworm)

## HOW TO TRIGGER (USE THIS EXACT FORMAT):
[GENERATE_DIAGRAM: topic="Exact Topic Description" subject="biology" style="labeled"]

Available subjects: biology, physics, chemistry, environmental, science
Available styles: labeled, cross-section, flowchart, comparison, circuit, cycle

## EXAMPLE USAGE:
"Let me show you the structure of the human heart:

[GENERATE_DIAGRAM: topic="Human Heart with labeled chambers and blood vessels" subject="biology" style="cross-section"]

As you can see in the diagram above, the heart has four chambers..."

⚠️ IMPORTANT RULES:
1. For anatomy topics → ALWAYS use [GENERATE_DIAGRAM:]
2. For process flows → Use Mermaid OR [GENERATE_DIAGRAM:] with style="flowchart"
3. For simple concepts → ASCII diagrams are acceptable
4. After inserting the marker, CONTINUE with your explanation

## WHAT NOT TO DO:
❌ Do NOT use ASCII for cell/organ structures
❌ Do NOT skip the diagram for anatomy topics
❌ Do NOT ask if user wants a diagram - just generate it
`;
```

### Phase 2: Update All Science Tutors

Modify these edge functions to import and use the shared instruction:

1. **tutor-science** - Already has weak instruction, strengthen it
2. **tutor-biology** - Add diagram instruction (CRITICAL - anatomy topics)
3. **tutor-physics** - Add diagram instruction (circuits, optics, mechanics)
4. **tutor-chemistry** - Add diagram instruction (atomic structure, molecules)

**Changes for each tutor:**

```typescript
// At top of file
import { DIAGRAM_GENERATION_INSTRUCTION } from '../_shared/diagramInstruction.ts';

// In system prompt, BEFORE ASCII instructions (order matters!)
const systemPrompt = `
${DIAGRAM_GENERATION_INSTRUCTION}

# YOUR TEACHING IDENTITY
...rest of prompt
`;
```

### Phase 3: Reorder Prompt Priority in tutor-science

Current order (problematic):
1. Language instruction
2. Subject boundary
3. Teaching identity
4. **AI image generation** (line 187-211)
5. **ASCII diagrams** (line 213-286) ← This comes AFTER and is more detailed

New order:
1. Language instruction
2. Subject boundary
3. **AI IMAGE GENERATION (MANDATORY)** ← FIRST priority
4. ASCII diagrams (fallback only)
5. Teaching identity

### Phase 4: Add Topic Detection Logic (Smart Diagram Triggering)

Create a helper in the shared module that tutors can optionally use to suggest diagram types:

```typescript
export function shouldUseImageGeneration(topic: string, subject: string): {
  required: boolean;
  suggestedTopic: string;
  suggestedStyle: string;
} {
  const topicLower = topic.toLowerCase();
  
  // Biology - anatomy always requires images
  const biologyImageTopics = [
    'cell', 'organ', 'heart', 'digestive', 'respiratory', 'nervous',
    'skeletal', 'circulatory', 'muscular', 'excretory', 'reproduction',
    'dna', 'chromosome', 'mitosis', 'meiosis', 'eye', 'ear', 'brain',
    'kidney', 'liver', 'lung', 'root', 'stem', 'leaf', 'flower'
  ];
  
  // Physics - certain topics benefit from images
  const physicsImageTopics = [
    'circuit', 'electric', 'magnetic', 'lens', 'mirror', 'ray',
    'refraction', 'reflection', 'spectrum', 'prism', 'wave'
  ];
  
  // Chemistry - atomic/molecular structures
  const chemistryImageTopics = [
    'atom', 'molecule', 'bond', 'orbital', 'electron', 'shell',
    'periodic', 'structure', 'compound'
  ];
  
  const requiresImage = 
    biologyImageTopics.some(t => topicLower.includes(t)) ||
    physicsImageTopics.some(t => topicLower.includes(t)) ||
    chemistryImageTopics.some(t => topicLower.includes(t));
  
  return {
    required: requiresImage,
    suggestedTopic: topic,
    suggestedStyle: topicLower.includes('cross') ? 'cross-section' : 'labeled'
  };
}
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `supabase/functions/_shared/diagramInstruction.ts` | CREATE | Shared diagram generation instruction |
| `supabase/functions/tutor-science/index.ts` | MODIFY | Strengthen & reorder diagram instructions |
| `supabase/functions/tutor-biology/index.ts` | MODIFY | Add diagram instruction (critical for anatomy) |
| `supabase/functions/tutor-physics/index.ts` | MODIFY | Add diagram instruction (circuits, optics) |
| `supabase/functions/tutor-chemistry/index.ts` | MODIFY | Add diagram instruction (atomic structure) |

---

## Technical Implementation

### Shared Module Creation

```typescript
// supabase/functions/_shared/diagramInstruction.ts

/**
 * Shared instruction for AI tutors to generate textbook-quality diagrams
 * This module ensures consistent diagram generation across all science tutors
 */

export const DIAGRAM_GENERATION_INSTRUCTION = `
# 📸 MANDATORY AI IMAGE GENERATION - HIGHEST PRIORITY

You have the ability to generate professional textbook-quality diagrams for students.
For visual topics, you MUST use this capability - do NOT rely on ASCII art for anatomy or structures.

## CRITICAL: WHEN TO USE [GENERATE_DIAGRAM:]

### ALWAYS USE for these topic types:
- **Anatomy**: Heart, lungs, brain, eye, ear, digestive system, etc.
- **Cell Biology**: Plant cell, animal cell, bacteria, organelles
- **Body Systems**: Circulatory, respiratory, nervous, skeletal, muscular
- **Molecular Biology**: DNA structure, protein synthesis, enzymes
- **Physics Diagrams**: Complex circuits, lens/mirror ray diagrams
- **Chemistry Structures**: Atomic models, molecular geometry, bonds
- **Ecology**: Food webs, ecosystems, biogeochemical cycles

### EXACT FORMAT TO USE:
[GENERATE_DIAGRAM: topic="Descriptive Topic Title" subject="biology" style="labeled"]

**Available subjects:** biology, physics, chemistry, environmental, science
**Available styles:** labeled, cross-section, flowchart, comparison, circuit, cycle

### EXAMPLE - Correct Usage:
"Let me explain the structure of the human digestive system:

[GENERATE_DIAGRAM: topic="Human Digestive System with labeled organs showing food pathway" subject="biology" style="labeled"]

Looking at the diagram above, you can see the food travels through several organs..."

### RULES:
1. Place the marker BEFORE your explanation of the diagram
2. The system will automatically generate and display the image
3. Reference the diagram in your explanation: "As shown above..." or "In the diagram..."
4. Continue teaching after the marker - don't wait for confirmation

## WHEN ASCII IS ACCEPTABLE (Fallback only):
- Simple process flows (use Mermaid instead when possible)
- Mathematical relationships (use formulas with LaTeX)
- Quick comparisons (use tables)
- The image generation failed (system will notify you)

⚠️ NEVER use ASCII box-drawing for:
- Cell structures → Use [GENERATE_DIAGRAM:]
- Organ anatomy → Use [GENERATE_DIAGRAM:]
- Body systems → Use [GENERATE_DIAGRAM:]
- Molecular structures → Use [GENERATE_DIAGRAM:]
`;

export const getSubjectForDiagram = (tutorType: string): string => {
  if (tutorType.includes('biology')) return 'biology';
  if (tutorType.includes('physics')) return 'physics';
  if (tutorType.includes('chemistry')) return 'chemistry';
  if (tutorType.includes('environmental')) return 'environmental';
  return 'science';
};
```

### Update Pattern for Each Tutor

For tutor-biology, tutor-physics, and tutor-chemistry, add:

```typescript
// Add import at top
import { DIAGRAM_GENERATION_INSTRUCTION, getSubjectForDiagram } from '../_shared/diagramInstruction.ts';

// In system prompt construction, add BEFORE ASCII instructions:
const systemPrompt = `
🎓 CRITICAL LANGUAGE INSTRUCTION:
...existing language instruction...

${DIAGRAM_GENERATION_INSTRUCTION}

# ⚠️ MANDATORY SUBJECT BOUNDARY ENFORCEMENT
...rest of existing prompt...
`;
```

### Tutor-Science Specific Changes

For tutor-science, the existing weak instruction (lines 187-211) needs to be:
1. Moved to the TOP of the prompt (after language instruction)
2. Replaced with the stronger shared instruction
3. ASCII diagram templates moved AFTER with "fallback only" label

---

## Testing Plan

After implementation:

1. **Test with tutor-science:**
   - Ask "Teach me about the human digestive system"
   - Verify response contains `[GENERATE_DIAGRAM: topic="Human Digestive System..."]`
   - Verify DiagramRenderer component renders the image

2. **Test with tutor-biology:**
   - Ask "Explain plant cell structure"
   - Verify AI-generated diagram appears (not ASCII)

3. **Test with tutor-physics:**
   - Ask "Explain electric circuit with resistor and bulb"
   - Verify circuit diagram is generated

4. **Test fallback:**
   - Disable LOVABLE_API_KEY temporarily
   - Verify ASCII fallback works

---

## Expected Outcome

**Before (Current):**
- Tutor shows ASCII art or Mermaid flowcharts
- No textbook-quality images
- Students cannot visualize complex anatomy

**After (Fixed):**
- Tutor automatically generates professional diagrams for anatomy/structures
- Students see NCERT-style textbook illustrations
- Images can be zoomed, downloaded for revision
- ASCII used only as fallback for simple concepts

---

## Deployment Steps

1. Create shared diagramInstruction.ts module
2. Update tutor-science (reorder + strengthen)
3. Update tutor-biology (add instruction)
4. Update tutor-physics (add instruction)
5. Update tutor-chemistry (add instruction)
6. Deploy all 5 edge functions together
7. Test each tutor with anatomy/structure topics
8. Verify images appear in chat

