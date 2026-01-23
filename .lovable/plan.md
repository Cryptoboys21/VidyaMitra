
# Fix Plan: Add Math Keyboard Shortcuts for Step-by-Step Problem Solving

## Problem Analysis

Students solving math problems in mastery tests need to type mathematical symbols like:
- **Trigonometric functions**: sin, cos, tan, cot, sec, cosec
- **Roots and powers**: √, ², ³, ⁿ, ∛
- **Greek letters**: π, θ, α, β, γ, Δ
- **Operators**: ±, ×, ÷, ≤, ≥, ≠, ≈, ∞
- **Fractions**: ½, ¼, ¾, or LaTeX format
- **Special symbols**: ∫, ∑, ∂, ∈, ∉

Currently, students use a standard `Textarea` component with no math input assistance. This makes step-by-step problem solving difficult on mobile and keyboard-limited devices.

---

## Solution: Math Symbol Toolbar Component

Create a **MathKeyboard** component that:
1. Appears above the answer textarea only for math-related subjects
2. Provides clickable buttons for common math symbols
3. Organizes symbols into logical categories
4. Inserts symbols at cursor position in the textarea
5. Works on both desktop and mobile

---

## Math-Related Subjects (Where Toolbar Shows)

Based on codebase analysis, the toolbar will appear for these subjects:
- **Math** / **Mathematics** / **JEE Math**
- **Physics**
- **Chemistry**
- **Accountancy** / **Financial Accounting**
- **Taxation**
- **Economics** (has formulas)
- **Data Structures** (Big O notation)
- **CMA** / **CFA** (financial calculations)

---

## Implementation Details

### Step 1: Create MathKeyboard Component

**New File:** `src/components/dashboard/MathKeyboard.tsx`

This component will:
- Accept a `textareaRef` prop to insert symbols at cursor
- Provide categorized symbol buttons organized in tabs
- Handle both plain text symbols and LaTeX shortcuts
- Support collapsible design to save screen space

**Symbol Categories:**

| Category | Symbols |
|----------|---------|
| **Basic** | + − × ÷ = ≠ ≈ ± |
| **Powers & Roots** | ² ³ ⁿ √ ∛ ⁴√ ^ |
| **Trig Functions** | sin cos tan cot sec cosec |
| **Greek Letters** | π θ α β γ Δ λ μ σ Ω |
| **Comparison** | < > ≤ ≥ ≪ ≫ |
| **Calculus** | ∫ ∑ ∏ ∂ ∞ lim d/dx |
| **Sets & Logic** | ∈ ∉ ⊂ ⊃ ∪ ∩ ∀ ∃ |
| **Fractions** | ½ ⅓ ¼ ⅔ ¾ ⅕ |

**Quick Insert Templates:**
- `sin(θ)` → inserts `sin(θ)`
- `√(x)` → inserts `√(x)`
- `x²` → inserts `x²`
- `a/b` → inserts fraction template

### Step 2: Integrate into MasteryTestInterface

**File:** `src/components/dashboard/MasteryTestInterface.tsx`

Changes:
1. Import the new `MathKeyboard` component
2. Create a ref for the answer textarea
3. Add logic to check if subject requires math keyboard
4. Render `MathKeyboard` above the textarea when applicable

```text
┌─────────────────────────────────────────┐
│  Question 3 of 5                        │
│  ────────────────                       │
│  Find the value of x if 2x² + 3x = 15   │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │ Math Symbols: [Expand ▼]          │  │
│  │ ──────────────────────────────── │  │
│  │ Basic:  + − × ÷ = ≠ ≈ ±          │  │
│  │ Powers: ² ³ ⁿ √ ∛ ^              │  │
│  │ Trig:   sin cos tan cot sec      │  │
│  │ Greek:  π θ α β γ Δ              │  │
│  └───────────────────────────────────┘  │
│                                         │
│  Your Answer:                           │
│  ┌───────────────────────────────────┐  │
│  │ 2x² + 3x - 15 = 0                 │  │
│  │ Using quadratic formula:          │  │
│  │ x = (-b ± √(b²-4ac)) / 2a        │  │
│  │ x = (-3 ± √(9+120)) / 4          │  │
│  │ x = (-3 ± √129) / 4              │  │
│  └───────────────────────────────────┘  │
│                                         │
│  [Previous] [Submit Answer] [Next]      │
└─────────────────────────────────────────┘
```

### Step 3: Subject Detection Helper

**File:** `src/lib/mathSubjects.ts`

Create a utility function to determine if a subject needs math keyboard:

```typescript
const MATH_SUBJECTS = [
  'math', 'mathematics', 'jee math', 'jee-math',
  'physics', 'chemistry',
  'accountancy', 'financial accounting', 'taxation',
  'economics', 'data structures',
  'cma', 'cfa', 'cat'
];

export function requiresMathKeyboard(subject: string): boolean {
  return MATH_SUBJECTS.some(s => 
    subject.toLowerCase().includes(s)
  );
}
```

### Step 4: Cursor Position Insertion

The key technical challenge is inserting symbols at the cursor position:

```typescript
const insertSymbol = (symbol: string) => {
  const textarea = textareaRef.current;
  if (!textarea) return;
  
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const currentValue = textarea.value;
  
  const newValue = 
    currentValue.substring(0, start) + 
    symbol + 
    currentValue.substring(end);
  
  // Trigger onChange with new value
  onChange(newValue);
  
  // Move cursor after inserted symbol
  setTimeout(() => {
    textarea.focus();
    textarea.setSelectionRange(start + symbol.length, start + symbol.length);
  }, 0);
};
```

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `src/components/dashboard/MathKeyboard.tsx` | **CREATE** | New math symbol toolbar component |
| `src/lib/mathSubjects.ts` | **CREATE** | Utility to detect math-related subjects |
| `src/components/dashboard/MasteryTestInterface.tsx` | **MODIFY** | Integrate MathKeyboard above answer textarea |
| `src/components/dashboard/TutorChat.tsx` | **MODIFY** | Add MathKeyboard above chat input for math tutors |

---

## Technical Considerations

### 1. Mobile Support
- Buttons sized for touch (min 44x44px)
- Collapsible keyboard to save space
- Horizontal scrolling for symbol rows

### 2. Accessibility
- Keyboard shortcuts for power users (optional)
- Screen reader labels for symbols
- Focus management after insertion

### 3. Performance
- Lazy load component only when needed
- Memoize symbol button rendering
- No re-renders on parent state changes

### 4. UX Design
- Default: Show collapsed "Math Symbols" bar
- Click to expand full keyboard
- Remember user's expand/collapse preference
- Visual feedback on symbol click

---

## Testing Checklist

After implementation:

1. ✅ Start a Math mastery test → Math keyboard appears
2. ✅ Start an English mastery test → Math keyboard does NOT appear
3. ✅ Click √ symbol → √ inserted at cursor position
4. ✅ Click "sin" → sin() inserted with cursor inside parentheses
5. ✅ Type in textarea, then click symbol → symbol inserted at cursor, not end
6. ✅ Test on mobile → buttons are touch-friendly
7. ✅ Submit answer with symbols → Answer evaluates correctly

---

## Symbol Rendering Note

The system already uses KaTeX for rendering AI tutor responses. For student input:
- **Plain Unicode symbols** (√, π, θ) work directly in textarea
- **LaTeX notation** ($\sqrt{x}$) can be used for complex expressions
- The AI evaluation functions already understand both formats

---

## Expected Behavior After Fix

**Before:**
```
Student: Types "squareroot of x squared plus y squared"
Problem: Hard to express formulas, wastes time
```

**After:**
```
Student: Clicks √ → types (x² → clicks ² → types + y² → clicks ²) 
Result: √(x² + y²) in seconds
```

---

## Phase 2 Enhancement (Future)

For advanced users, consider adding:
- LaTeX preview panel (shows rendered formula)
- Equation templates (quadratic formula, derivatives)
- Handwriting recognition for tablets
- Voice-to-math conversion

