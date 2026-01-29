
# Complete Science Diagram Enhancement Plan

## Problem Analysis

After thorough codebase review, I found:

1. **Current Implementation Issues:**
   - The Science tutor is instructed to use ASCII art diagrams (box-drawing characters like `─ │ ┌ ┐`)
   - These ASCII diagrams render as plain monospace text - not visually appealing
   - Mermaid is already installed and configured in TutorMessage.tsx but not being utilized
   - Mermaid supports many diagram types beyond flowcharts: classDiagram, stateDiagram, erDiagram, mindmap, etc.

2. **What Mermaid Actually Supports:**
   - `flowchart` - Process flows, cycles
   - `classDiagram` - Structures with attributes (perfect for cells, organs)
   - `stateDiagram` - State transitions (perfect for life cycles, phase changes)
   - `erDiagram` - Entity relationships (perfect for ecosystems, food chains)
   - `mindmap` - Concept hierarchies
   - `pie` - Data distribution
   - `block-beta` - Block diagrams (NEW - good for structures)

---

## Solution: Hybrid Diagram System

Instead of choosing one approach, we'll implement a **smart hybrid system**:

1. **Mermaid for Dynamic/Relational Diagrams:**
   - Processes (digestion, photosynthesis, water cycle)
   - Relationships (food chains, ecosystems)
   - Comparisons (animal vs plant cell features)
   - Hierarchies (classification, body systems)

2. **Enhanced ASCII for Structural Diagrams:**
   - Cross-sections (cell, atom, eye)
   - Spatial layouts (circuits, organ systems)
   - Labeled anatomical diagrams

3. **Fallback System:** If Mermaid fails, show formatted ASCII version

---

## Implementation Plan

### Phase 1: Update Science Tutor System Prompt

**File:** `supabase/functions/tutor-science/index.ts`

Replace the current ASCII-only diagram instructions with a smart hybrid approach:

```typescript
# 📊 SMART DIAGRAM SYSTEM - MANDATORY FOR EVERY CONCEPT

You MUST include visual diagrams for EVERY concept. Choose the RIGHT diagram type:

## 1. USE MERMAID FOR:
- Processes & Cycles (digestion, water cycle, carbon cycle)
- Relationships (food chains, ecosystems)
- Comparisons (animal vs plant cell)
- Hierarchies (classification, body systems)
- State changes (matter phases, life cycles)

### Mermaid Syntax Examples:

**Process/Cycle (flowchart):**
\`\`\`mermaid
flowchart LR
    A[Sunlight] --> B[Leaf Chloroplast]
    B --> C{Photosynthesis}
    C --> D[Glucose]
    C --> E[Oxygen]
    F[CO2] --> C
    G[H2O] --> C
\`\`\`

**Structure with Parts (classDiagram):**
\`\`\`mermaid
classDiagram
    class PlantCell {
        +Cell Wall: Rigid outer layer
        +Cell Membrane: Controls entry
        +Nucleus: Contains DNA
        +Chloroplast: Photosynthesis
        +Vacuole: Storage, large
        +Cytoplasm: Gel-like medium
    }
\`\`\`

**Comparison (classDiagram side-by-side):**
\`\`\`mermaid
classDiagram
    class PlantCell {
        +Cell Wall: Present
        +Chloroplast: Present
        +Vacuole: Large, central
        +Shape: Fixed, rectangular
    }
    class AnimalCell {
        +Cell Wall: Absent
        +Chloroplast: Absent
        +Vacuole: Small, multiple
        +Shape: Irregular, round
    }
\`\`\`

**Life Cycle (stateDiagram):**
\`\`\`mermaid
stateDiagram-v2
    [*] --> Egg
    Egg --> Larva: Hatching
    Larva --> Pupa: Molting
    Pupa --> Adult: Metamorphosis
    Adult --> Egg: Reproduction
\`\`\`

**Food Chain (flowchart):**
\`\`\`mermaid
flowchart LR
    A[🌿 Grass<br>Producer] --> B[🐰 Rabbit<br>Primary Consumer]
    B --> C[🦊 Fox<br>Secondary Consumer]
    C --> D[🦅 Eagle<br>Tertiary Consumer]
\`\`\`

**Ecosystem Relationships (erDiagram):**
\`\`\`mermaid
erDiagram
    PRODUCER ||--o{ HERBIVORE : eaten_by
    HERBIVORE ||--o{ CARNIVORE : eaten_by
    DECOMPOSER ||--o{ PRODUCER : nutrients_to
\`\`\`

**Hierarchy (mindmap):**
\`\`\`mermaid
mindmap
    root((Living Things))
        Animals
            Vertebrates
                Fish
                Birds
                Mammals
            Invertebrates
                Insects
                Worms
        Plants
            Flowering
            Non-flowering
\`\`\`

## 2. USE ASCII ART FOR:
- Cross-section diagrams (atom, cell, eye)
- Spatial layouts (circuits, body systems)
- Detailed labeled structures

### ASCII Structure Templates:

**Atom Cross-Section:**
\`\`\`text
        CARBON ATOM (Atomic No. 6)
        
              e⁻    e⁻
               ╲    ╱
          e⁻ ── ╭──────╮ ── e⁻
               │ ⊕⊕⊕  │
               │ ○○○  │  ← Nucleus
               │ ⊕⊕⊕  │    (6p, 6n)
          e⁻ ── ╰──────╯ ── e⁻
               ╱    ╲
              e⁻    e⁻
        
        ⊕ = Proton (+)  ○ = Neutron (0)
        e⁻ = Electron (-)
\`\`\`

**Cell Cross-Section:**
\`\`\`text
    ╔═══════════════════════════════════╗
    ║         PLANT CELL                ║
    ║  ┌─────────────────────────────┐  ║◄─ Cell Wall
    ║  │ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ ○ │  ║◄─ Cell Membrane
    ║  │   ╭───────────────────╮    │  ║
    ║  │   │     VACUOLE       │    │  ║◄─ Central Vacuole
    ║  │   │   (Water Store)   │    │  ║
    ║  │   ╰───────────────────╯    │  ║
    ║  │  ┌────┐                    │  ║
    ║  │  │ NU │◄─ Nucleus (DNA)    │  ║
    ║  │  └────┘   ◉ Mitochondria   │  ║
    ║  │   ▓▓ Chloroplast           │  ║
    ║  │   ～～ Cytoplasm            │  ║
    ║  └─────────────────────────────┘  ║
    ╚═══════════════════════════════════╝
\`\`\`

**Electric Circuit:**
\`\`\`text
        SIMPLE SERIES CIRCUIT
        
    ┌────────────[+]────────────┐
    │            ─║─            │
    │          BATTERY          │
    │                           │
    ├─────┤ 💡 BULB 1 ├─────────┤
    │                           │
    ├─────┤ 💡 BULB 2 ├─────────┤
    │                           │
    └────────○──/──○────────────┘
             SWITCH (OPEN)
    
    ⚡ Current flows: + → Bulb1 → Bulb2 → -
\`\`\`

## DIAGRAM SELECTION RULES:

| Concept Type | Best Diagram | Format |
|-------------|--------------|--------|
| Process/Cycle | flowchart | Mermaid |
| Structure Parts | classDiagram | Mermaid |
| Comparisons | classDiagram | Mermaid |
| Life Cycles | stateDiagram | Mermaid |
| Food Chains | flowchart | Mermaid |
| Classifications | mindmap | Mermaid |
| Cross-Sections | ASCII art | Code block |
| Circuits | ASCII art | Code block |
| Atomic Structure | ASCII art | Code block |

## CRITICAL RULES:
1. EVERY concept MUST have at least one diagram
2. Use Mermaid for dynamic relationships, ASCII for spatial structures
3. Always wrap diagrams in proper code blocks (\`\`\`mermaid or \`\`\`text)
4. Label all parts clearly
5. Keep diagrams under 15 lines for readability
6. Use emojis sparingly in Mermaid for visual appeal
```

### Phase 2: Update TutorMessage.tsx for Better ASCII Rendering

**File:** `src/components/dashboard/TutorMessage.tsx`

Enhance the code block rendering to give ASCII diagrams better visual treatment:

```typescript
// In the code component, add special handling for 'text' language blocks
if (!inline && (language === 'text' || language === 'ascii' || className?.includes('diagram'))) {
  return (
    <div className="my-5 bg-slate-900 dark:bg-slate-950 rounded-xl p-4 overflow-x-auto border border-slate-700">
      <pre className="text-sm text-green-400 font-mono leading-relaxed whitespace-pre">
        <code>{children}</code>
      </pre>
    </div>
  );
}
```

This gives ASCII diagrams a terminal-like appearance with:
- Dark background for contrast
- Green monospace text (like a terminal)
- Preserved whitespace for alignment
- Rounded corners and padding

### Phase 3: Improve Mermaid Theme Configuration

**File:** `src/components/dashboard/TutorMessage.tsx`

Update Mermaid initialization for better Science diagram rendering:

```typescript
mermaid.initialize({
  startOnLoad: true,
  theme: 'base',
  securityLevel: 'loose',
  fontFamily: 'Inter, system-ui, sans-serif',
  themeVariables: {
    // Primary colors for nodes
    primaryColor: '#3b82f6',      // Blue
    primaryTextColor: '#ffffff',
    primaryBorderColor: '#2563eb',
    
    // Secondary (for comparison diagrams)
    secondaryColor: '#10b981',    // Green
    secondaryTextColor: '#ffffff',
    secondaryBorderColor: '#059669',
    
    // Tertiary (for highlights)
    tertiaryColor: '#f59e0b',     // Amber
    tertiaryTextColor: '#000000',
    
    // Lines and connections
    lineColor: '#64748b',
    
    // Background
    background: '#f8fafc',
    mainBkg: '#ffffff',
    
    // Text
    textColor: '#1e293b',
    fontSize: '14px',
    
    // Class diagram specific
    classText: '#1e293b',
    
    // State diagram specific
    labelBoxBkgColor: '#e2e8f0',
    labelBoxBorderColor: '#94a3b8',
  },
  flowchart: {
    htmlLabels: true,
    curve: 'basis',
    padding: 15,
    nodeSpacing: 50,
    rankSpacing: 50,
  },
  classDiagram: {
    useMaxWidth: true,
  },
  stateDiagram: {
    useMaxWidth: true,
  },
  mindmap: {
    useMaxWidth: true,
    padding: 20,
  }
});
```

### Phase 4: Update Other Science-Related Tutors

Apply the same hybrid diagram system to:
- `tutor-biology/index.ts`
- `tutor-chemistry/index.ts`
- `tutor-physics/index.ts`
- `tutor-environmental-studies/index.ts`

Each will get subject-specific diagram examples:
- **Biology:** Cell diagrams, body systems, life cycles
- **Chemistry:** Molecular structures, reaction flows, periodic table sections
- **Physics:** Circuit diagrams, force diagrams, wave patterns
- **Environmental:** Ecosystem maps, carbon cycle, food webs

---

## Files to Modify

| File | Changes |
|------|---------|
| `supabase/functions/tutor-science/index.ts` | Replace ASCII-only instructions with hybrid Mermaid + ASCII system |
| `src/components/dashboard/TutorMessage.tsx` | Enhance ASCII rendering, improve Mermaid theme |
| `supabase/functions/tutor-biology/index.ts` | Add Mermaid diagram instructions |
| `supabase/functions/tutor-chemistry/index.ts` | Add Mermaid diagram instructions |
| `supabase/functions/tutor-physics/index.ts` | Add Mermaid diagram instructions |

---

## Expected Outcomes

**Before (Current):**
- ASCII diagrams render as plain monospace text
- Only flowcharts being generated
- No structural diagrams for cells, atoms, etc.

**After (Enhanced):**
- Mermaid renders beautiful interactive diagrams for processes
- ASCII diagrams get terminal-style dark theme for better visibility
- Proper structural diagrams for biology (cells), chemistry (atoms), physics (circuits)
- Smart selection: Mermaid for relationships, ASCII for cross-sections

---

## Diagram Type Examples

| Concept | Diagram Type | Rendering |
|---------|--------------|-----------|
| Photosynthesis | Mermaid flowchart | Interactive SVG |
| Cell Structure | Mermaid classDiagram | Interactive SVG |
| Animal vs Plant Cell | Mermaid classDiagram comparison | Interactive SVG |
| Butterfly Life Cycle | Mermaid stateDiagram | Interactive SVG |
| Food Chain | Mermaid flowchart | Interactive SVG |
| Atom Cross-Section | ASCII art | Terminal-style dark theme |
| Electric Circuit | ASCII art | Terminal-style dark theme |
| Eye Cross-Section | ASCII art | Terminal-style dark theme |

---

## Technical Notes

1. **Why not replace Mermaid?** Mermaid is already installed, well-configured, and supports many diagram types. The issue was the AI wasn't being instructed to use it properly.

2. **Why keep ASCII?** For true spatial/cross-section diagrams (like atom structure or circuit layouts), ASCII provides better control over positioning than Mermaid.

3. **No breaking changes:** This enhancement only modifies system prompts and styling - existing functionality remains intact.

4. **Testing approach:** After implementation, test with specific Science concepts:
   - "Explain photosynthesis" → Should produce Mermaid flowchart
   - "Explain cell structure" → Should produce Mermaid classDiagram
   - "Compare animal and plant cells" → Should produce side-by-side classDiagram
   - "Explain atomic structure" → Should produce ASCII cross-section
