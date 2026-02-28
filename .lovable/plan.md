

# VidyaMitra Drishti API -- Implementation Plan

## What Drishti Does

A student photographs their handwritten notebook work. The image is uploaded, processed by a Vision-Language Model (Gemini 2.5 Pro -- already available via Lovable AI gateway), which internally solves the problem, compares its solution step-by-step against the student's work, identifies the exact first step where a logical/mathematical/conceptual error occurred, and returns a Socratic hint that guides the student to fix it themselves. It never gives the answer.

Every scan event feeds into the existing Learning DNA engine, updates the student's mastery score, and is visible on the Parent and Institution dashboards.

---

## Architecture Overview

```text
Student App (Camera/Upload)
       |
       v
  [drishti-scan] Edge Function
       |
       ├── 1. Upload image to storage bucket "drishti-scans"
       ├── 2. Convert image to base64 (reuse imageProcessing.ts)
       ├── 3. Call Lovable AI Gateway (Gemini 2.5 Pro, vision-capable)
       │       - System prompt: Drishti Cognitive Tutor prompt
       │       - Tool calling for structured output
       │       - Returns: isCorrect, errorStepIndex, socraticHint, conceptTag, subject, chapter, topic
       ├── 4. Map conceptTag → DNA pattern ID (dnaMapper logic)
       ├── 5. Insert scan_events row + dna_scan_logs row
       ├── 6. Update Learning DNA via updateDNAFromEvent()
       ├── 7. Update student grades/mastery via existing grading hooks
       └── 8. Return result to frontend

  [drishti-result] Edge Function (GET)
       └── Fetch scan result by ID (for polling if async needed)

  [drishti-history] Edge Function (GET)
       └── Fetch scan history for student/institution dashboard
```

---

## Database Changes (Migration)

### New Table: `drishti_scan_events`

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | Scan event ID |
| student_id | uuid NOT NULL | References auth user |
| session_id | uuid | Optional study session link |
| image_url | text NOT NULL | Path in drishti-scans bucket |
| status | text NOT NULL DEFAULT 'processing' | processing, correct, error_found, unreadable, failed |
| subject | text | Detected or provided subject |
| chapter | text | Detected or provided chapter |
| topic | text | Detected or provided topic |
| is_correct | boolean | Whether work is correct |
| error_step_index | integer | 1-based index of first wrong step |
| error_step_text | text | The student's actual wrong step transcribed |
| correct_step_hint | text | What the correct approach should look like (internal, not shown) |
| socratic_hint | text | The hint shown to student |
| concept_tag | text | Error category from VLM (e.g., "sign_distribution_error") |
| mapped_dna_point_id | integer | DNA pattern ID (1-127) |
| mapped_dna_point_name | text | DNA pattern name |
| error_severity | text DEFAULT 'medium' | low, medium, high |
| total_steps_detected | integer | Number of steps the student wrote |
| transcription | text | Full transcription of student work |
| vlm_internal_solution | text | AI's own solution (hidden from student) |
| processing_latency_ms | integer | Time taken to process |
| confidence | numeric | AI confidence in its analysis (0-1) |
| classroom_id | uuid | Optional institution classroom link |
| created_at | timestamptz DEFAULT now() | |

RLS policies:
- Students can read/insert their own scans
- Teachers can read scans for students in their classrooms
- Institute owners can read scans for their institute's classrooms
- Parents can read their linked child's scans (via existing parent-student linkage)

### New Table: `drishti_dna_logs`

| Column | Type | Description |
|--------|------|-------------|
| id | uuid PK | |
| scan_event_id | uuid NOT NULL | References drishti_scan_events |
| student_id | uuid NOT NULL | |
| dna_point_id | integer NOT NULL | 1-127 |
| dna_point_name | text NOT NULL | |
| concept_tag | text NOT NULL | Original VLM concept tag |
| misconception_type | text | Category of misconception |
| mastery_score_change | numeric | Delta applied to DNA confidence |
| confidence_before | numeric | DNA confidence before update |
| confidence_after | numeric | DNA confidence after update |
| created_at | timestamptz DEFAULT now() | |

RLS: Same as scan_events (student owns their data, teachers/parents/institutes can read).

### New Storage Bucket: `drishti-scans`

Private bucket for uploaded notebook photos. RLS: authenticated users can upload to their own folder (`user_id/`), read their own files.

### Enable Realtime on `drishti_scan_events`

For live dashboard updates when scans complete.

---

## Edge Functions

### 1. `supabase/functions/drishti-scan/index.ts` (Main endpoint)

**Input**: multipart/form-data with image file + JSON body (optional: subject, chapter, topic, session_id, classroom_id)

**Flow**:
1. Authenticate user via Bearer token
2. Validate image (max 5MB, image/* mime types only)
3. Upload image to `drishti-scans/{user_id}/{timestamp}.jpg`
4. Create `drishti_scan_events` row with status='processing'
5. Convert image to base64 using existing `imageProcessing.ts` pattern
6. Call Lovable AI Gateway with `google/gemini-2.5-pro` (vision-capable, best for handwriting + reasoning):
   - System prompt: The Drishti Cognitive Tutor prompt (detailed below)
   - User content: [image, context text]
   - Tool calling for structured output with schema:
     ```
     {
       is_correct: boolean,
       error_step_index: number (0 if correct),
       error_step_text: string,
       socratic_hint: string,
       concept_tag: string,
       subject: string,
       chapter: string,
       topic: string,
       total_steps: number,
       transcription: string,
       internal_solution: string,
       error_severity: "low"|"medium"|"high",
       confidence: number
     }
     ```
7. Map `concept_tag` to DNA pattern ID using a mapping function (detailed below)
8. Update `drishti_scan_events` row with results
9. Insert `drishti_dna_logs` row
10. Call `updateDNAFromEvent()` with event_type `'error_pattern'` or `'question_answered'` depending on `is_correct`
11. Return structured response:
    ```json
    {
      "scanEventId": "uuid",
      "isCorrect": false,
      "errorStepIndex": 3,
      "socraticHint": "Look at step 3 where you distributed the negative sign...",
      "conceptTag": "sign_distribution_error",
      "mappedDNAPoint": 83,
      "subject": "Mathematics",
      "chapter": "Algebra",
      "topic": "Linear Equations",
      "totalSteps": 5,
      "confidence": 0.92,
      "processingLatencyMs": 1847
    }
    ```

**System Prompt for VLM** (embedded in edge function):
```
You are the VidyaMitra Drishti Cognitive Tutor. You are analyzing handwritten student work.

YOUR RULES:
1. NEVER give the final answer.
2. NEVER solve the problem for the student in your hint.
3. Transcribe the student's steps internally.
4. Solve the problem internally (hidden from user -- store in internal_solution).
5. Compare your steps to the student's steps.
6. Identify the EXACT first line/step where the logical, mathematical, or conceptual error occurred.
7. Generate a 'Socratic Hint' that points the student to their specific flawed step and asks a guiding question to help them realize the mistake themselves.
8. Categorize the error into a specific concept tag.
9. Identify the subject, chapter, and topic from the content.
10. If the work is entirely correct, congratulate the student and confirm their approach.
11. If the handwriting is unreadable, set status to unreadable and explain which parts you cannot read.

ERROR CATEGORIES (use these as concept_tag):
- sign_distribution_error, arithmetic_calculation, fraction_simplification, exponent_rule_misapplication
- equation_balancing, variable_isolation, unit_conversion, formula_misapplication
- geometric_property_error, trigonometric_identity, derivative_rule, integration_technique
- chemical_equation_balancing, stoichiometry_error, organic_mechanism, nomenclature_error
- diagram_interpretation, graph_reading, data_table, significant_figures
- grammar_error, sentence_structure, vocabulary_usage, comprehension_inference
- factual_recall, chronological_error, cause_effect, analytical_reasoning
- Any other specific concept tag that accurately describes the error

SOCRATIC HINT GUIDELINES:
- Point to the exact step number where the error is
- Ask a question that makes the student reconsider that step
- Reference the specific concept they misapplied
- Be encouraging -- frame it as "almost there" not "you're wrong"
- Maximum 3 sentences
```

**Concept-to-DNA Mapping Function** (inside the edge function):

Maps VLM concept tags to the existing 127 DNA pattern IDs. Uses a keyword-based approach:

```
sign_distribution → #83 (math_algebra)
arithmetic_calculation → #14 (careless_calc)
fraction_simplification → #83 (math_algebra)
equation_balancing → #83 (math_algebra) + #28 (sequencing_error)
chemical_equation_balancing → #93 (chemistry_organic) or #94 (chemistry_inorganic)
formula_misapplication → #20 (procedural_memory_weak)
unit_conversion → #31 (unit_conversion)
geometric_property → #84 (math_geometry)
derivative_rule → #85 (math_calculus)
grammar_error → #111 (english_grammar)
factual_recall → #24 (rapid_forgetting)
...etc
```

This is a static mapping object, not AI-generated. Falls back to `#13 (conceptual_misunderstanding)` for unrecognized tags.

### 2. `supabase/functions/drishti-result/index.ts` (Polling endpoint)

Simple GET endpoint: takes `scan_event_id` as query param, returns the scan event row. Used if frontend wants to poll for async results (though the primary flow is synchronous).

### 3. `supabase/functions/drishti-history/index.ts` (History/Dashboard endpoint)

GET endpoint with query params: `student_id` (optional, for teachers/parents), `classroom_id` (optional, for institutions), `subject` (optional filter), `limit`, `offset`.

Returns aggregated data:
- Recent scan events with results
- Error pattern distribution (grouped by concept_tag)
- Most common misconceptions
- Improvement trends (comparing recent vs older scans)

This feeds the Institution and Parent dashboards.

---

## Frontend Changes

### New Component: `src/components/dashboard/DrishtiScanner.tsx`

The main Drishti interface accessible from the student dashboard:

1. **Camera/Upload Section**: 
   - "Take Photo" button (uses device camera via `<input type="file" capture="environment">`)
   - "Upload Image" button (file picker)
   - Image preview with crop/rotate controls
   - Subject/Chapter/Topic optional dropdowns (pre-populated from student's textbooks)

2. **Analysis Results Section**:
   - Loading state with "Analyzing your work..." animation
   - If correct: green checkmark with congratulatory message
   - If error found:
     - Step-by-step transcription with the error step highlighted in red
     - Socratic hint displayed prominently in a card
     - "Try Again" button to re-photograph after fixing
     - DNA pattern badge showing which learning pattern was affected
   - If unreadable: message asking to retake photo with tips

3. **History Section**:
   - List of past scans with thumbnails, subject, result (correct/error), date
   - Error pattern summary chart (which types of mistakes are most common)
   - "Improvement streak" showing consecutive correct scans

### Dashboard Integration

- **Student Dashboard** (`StudentDashboard.tsx`): Add "Drishti Scanner" as a new tab/section
- **Parent Dashboard** (`ParentDashboard.tsx`): Add "Notebook Analysis" section showing child's scan history, error patterns, and improvement trends
- **Institution Dashboard** (`InstituteDashboard.tsx`): Add "Class Misconception Heatmap" showing aggregated error patterns across students in a classroom
- **Sidebar** (`DashboardSidebar.tsx`): Add Drishti entry with camera icon

### Routes

- Add `/dashboard` section for Drishti (handled within existing dashboard routing)

---

## Files Created

1. `supabase/functions/drishti-scan/index.ts` -- Main scan + analyze endpoint
2. `supabase/functions/drishti-result/index.ts` -- Result polling endpoint
3. `supabase/functions/drishti-history/index.ts` -- History/dashboard data endpoint
4. `src/components/dashboard/DrishtiScanner.tsx` -- Student-facing scanner UI

## Files Modified

1. `src/components/dashboard/DashboardSidebar.tsx` -- Add Drishti nav item
2. `src/components/dashboard/StudentDashboard.tsx` -- Add Drishti tab
3. `src/components/dashboard/ParentDashboard.tsx` -- Add notebook analysis section
4. `src/components/dashboard/InstituteDashboard.tsx` -- Add misconception heatmap
5. `supabase/config.toml` -- Add drishti-scan, drishti-result, drishti-history function entries

## What This Does NOT Include

- Real-time camera preview with live analysis (initial version is photo upload only)
- Multi-page notebook scanning (one page per scan)
- Handwriting style training per student (Gemini handles handwriting recognition natively)
- Custom OCR model training (relies entirely on Gemini 2.5 Pro's vision capabilities)
- Offline mode (requires internet for AI processing)

## Technical Constraints

- **Latency target**: Sub-3 seconds for the full round trip (image upload + AI analysis + DB writes). Gemini 2.5 Pro vision typically responds in 1.5-2.5 seconds. The routing and DB layer adds ~200-500ms.
- **Image size limit**: 5MB max (enforced by existing storage quota system)
- **Model choice**: `google/gemini-2.5-pro` is mandatory here -- it is the only model in the Lovable AI gateway that combines strong vision capabilities with complex multi-step reasoning needed to internally solve problems and compare step-by-step.
- **No new API keys needed**: Uses existing `LOVABLE_API_KEY` (auto-provisioned)
- **No new dependencies**: All frontend components use existing UI primitives (Card, Button, Progress, Badge, Tabs)

