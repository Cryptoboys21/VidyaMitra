

# Drishti API Accuracy, Latency & Subject Mapping Audit

## Findings

### 1. No Production Data Exists
The `drishti_scan_events` table exists but has **zero rows**. There is no production scan data to measure real latency or accuracy. Any latency/accuracy numbers would be fabricated. The system has never been used by a real student in production.

**What this means**: We cannot measure P50/P95 latency or accuracy rates. We can only audit the code for correctness and identify structural issues.

### 2. Critical Bug: Frontend Sends Empty Subject Metadata
**File**: `src/components/dashboard/DrishtiScanner.tsx`, line 77

```typescript
formData.append("metadata", JSON.stringify({}));  // Always empty!
```

The scanner UI never passes subject/chapter/topic context to the backend. The AI must infer the subject entirely from the handwritten image. This means:
- The `subject` column in `drishti_scan_events` will only contain whatever Gemini guesses from the image
- DNA updates use the AI-guessed subject, which may not match the student's actual active tutor/subject
- No connection between what tutor the student is using and what Drishti reports

**Fix**: Pass the student's current active subject context from the profile or from the page they launched Drishti from.

### 3. DNA Concept Mapping Coverage Gaps
The `CONCEPT_TO_DNA` map (lines 11-40) maps 28 concept tags to DNA points, but only covers **16 of 45 performance patterns** (83-127). Missing subject-specific DNA points:

| DNA Point ID | Name | Subject | Covered? |
|---|---|---|---|
| 86 | math_statistics | Math | No |
| 87 | math_trigonometry | Math | No (trigonometric_identity maps to 84/geometry incorrectly) |
| 88-92 | physics_* | Physics | No |
| 95 | chemistry_physical | Chemistry | No |
| 96-99 | biology_* | Biology | No |
| 100-102 | history_* | History | No |
| 103-105 | geography_* | Geography | No |
| 106-107 | polity_* | Polity/UPSC | No |
| 108-110 | economics_* | Economics | No |
| 113 | english_writing | English | No |
| 114-117 | GK, current affairs, reasoning | Multiple | No |

**Impact**: When a student makes a physics error in a notebook scan, Drishti maps it to generic `conceptual_misunderstanding` (ID 13) instead of physics-specific DNA points. The DNA profile loses subject-level granularity for 29 out of 45 performance patterns.

### 4. Trigonometry Mapping Bug
Line 21: `trigonometric_identity` maps to `{ id: 84, name: "math_geometry" }` — but should map to `{ id: 87, name: "math_trigonometry" }`.

### 5. Tutor-to-Drishti Integration Gap
There is **no connection** between the tutor the student is currently using and the Drishti scanner. The scanner is a standalone tool. When a student is chatting with `tutor-physics` and switches to Drishti, the scanner doesn't know the context is Physics. The student could be solving a physics problem but Drishti might tag it as "Mathematics" based on the equations visible.

### 6. Latency Architecture Analysis (Code-Based)
From the code, the expected latency breakdown:
- Image upload to storage: ~200-500ms per image (parallel via Promise.all)
- Handwriting profile fetch: ~50-100ms (parallel with upload)
- Scan event DB insert: ~50-100ms per page (parallel)
- **Gemini 2.5 Pro VLM call**: ~3,000-8,000ms (dominant cost — vision model with tool calling)
- Handwriting profile update (fire-and-forget): ~1,000-2,000ms (non-blocking)
- DNA engine call: ~200-500ms (non-blocking)

**Expected total**: 4-10 seconds for single page, 5-12 seconds for multi-page.

---

## Implementation Plan

### Phase 1: Fix Empty Metadata Bug
**File**: `src/components/dashboard/DrishtiScanner.tsx`

The `DrishtiScanner` component receives `profile` as a prop. We need to:
1. Accept an optional `activeSubject` prop (passed from the parent when Drishti is opened from a tutor context)
2. Pass available context (subject from profile's recent activity or active tutor) in the metadata JSON
3. Allow the user to optionally select a subject before scanning via a dropdown (using `DISPLAY_SUBJECTS` from `subjectNameMapping.ts`)

### Phase 2: Fix DNA Concept Mapping Gaps
**File**: `supabase/functions/drishti-scan/index.ts`

Expand `CONCEPT_TO_DNA` to cover all 45 performance patterns. Add missing mappings:
- Physics errors: `physics_mechanics_error` → 88, `electromagnetic_error` → 89, `thermodynamics_error` → 90, `optics_error` → 91, `modern_physics_error` → 92
- Biology errors: `cell_biology_error` → 96, `genetics_error` → 97, `ecology_error` → 98, `human_physiology_error` → 99
- History/Geography/Polity/Economics concept tags
- Fix `trigonometric_identity` → ID 87
- Add `chemistry_physical_error` → 95

Also expand the AI system prompt's ERROR CATEGORIES list to include the new concept tags so Gemini actually returns them.

### Phase 3: Add Subject Context from AI Prompt
**File**: `supabase/functions/drishti-scan/index.ts`

When subject metadata is provided from the frontend, add a stronger hint to the system prompt:
```
"The student is currently studying {subject}. Use this context to improve transcription accuracy and error categorization."
```

This helps Gemini make better concept_tag selections when the handwriting is ambiguous between subjects.

### Phase 4: Add Latency Tracking & Accuracy Dashboard
Since there's no production data yet, add instrumentation to track accuracy over time:
- The `processing_latency_ms` column already exists — good
- Add a new section in the existing Admin dashboard showing Drishti metrics: scan count, avg latency, accuracy rate (correct vs error_found vs unreadable), top concept tags
- Query `drishti_scan_events` for these metrics

---

## Files to Change

| File | Change |
|---|---|
| `src/components/dashboard/DrishtiScanner.tsx` | Add subject selector dropdown before scan, pass subject in metadata |
| `supabase/functions/drishti-scan/index.ts` | Expand CONCEPT_TO_DNA (add ~25 mappings), fix trig bug, update ERROR CATEGORIES in system prompt |
| `src/components/dashboard/AdminDashboard.tsx` | Add Drishti accuracy/latency metrics section |

