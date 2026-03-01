

# Honest Assessment of the 5 Requested Features

Before planning, here is the truth about each item:

## 1. Real-time Camera Preview with Live Analysis -- IMPLEMENTABLE (with constraints)

We can open a live camera feed using the browser's `getUserMedia` API and show a `<video>` preview. When the student taps "Capture", we grab a frame from the canvas and send it to the existing `drishti-scan` edge function. This is a genuine real-time camera preview with one-tap capture.

What we CANNOT do: continuous frame-by-frame analysis while the camera is open. Each AI call takes 2-3 seconds and costs credits. Streaming video frames to Gemini is not supported by the Lovable AI gateway. The honest implementation is: live preview, manual capture, then analysis.

## 2. Multi-page Notebook Scanning -- IMPLEMENTABLE

Allow students to photograph multiple pages in sequence before submitting. Store all images in an array, show thumbnails with page numbers, let them reorder/delete pages, then send all pages as a batch to a modified `drishti-scan` call that includes all images in one VLM request. Gemini 2.5 Pro supports multiple images in a single message.

This requires: modifying `DrishtiScanner.tsx` to support a page queue, and modifying `drishti-scan/index.ts` to accept multiple images and include all of them in the VLM context.

## 3. Handwriting Style Training Per Student -- NOT IMPLEMENTABLE (honestly)

Training a model on a specific student's handwriting requires fine-tuning a vision model on labeled samples of that student's writing. Gemini 2.5 Pro does not support fine-tuning through the Lovable AI gateway. There is no mechanism to create per-student model weights.

**What we CAN do instead** (honest alternative): Store a "handwriting profile" per student -- notes about their writing style (e.g., "writes 7 with a cross", "t and l look similar") -- and include this context in the system prompt for subsequent scans. This is prompt-based adaptation, not model training. It genuinely helps recognition accuracy by giving the VLM context, but it is not "training".

## 4. Custom OCR Model Training -- NOT IMPLEMENTABLE

Same fundamental limitation as #3. We cannot train or fine-tune models through the AI gateway. Gemini 2.5 Pro's built-in vision handles handwriting recognition natively and is already very strong. Building a custom OCR pipeline would require: labeled training data infrastructure, a model training service (not available in Lovable), GPU compute for training, and a model serving infrastructure. None of this exists in our stack.

**This will NOT be implemented.** Claiming otherwise would be dishonest.

## 5. Offline Mode -- NOT IMPLEMENTABLE

The core value of Drishti is the VLM analysis (Gemini 2.5 Pro). This requires an internet connection. There is no way to run Gemini locally in the browser. Smaller on-device models (e.g., via `@huggingface/transformers` which is already installed) cannot perform the multi-step reasoning needed: internally solve problems, compare step-by-step, generate Socratic hints.

**What we CAN do instead** (honest alternative): Cache previous scan results in IndexedDB/localStorage so students can review their past hints and corrections offline. Queue photos taken offline for automatic upload and analysis when connectivity returns. This is "offline-tolerant", not "offline mode".

---

## Implementation Plan (3 features that are real)

### Feature 1: Live Camera Preview with One-Tap Capture

**Modify**: `src/components/dashboard/DrishtiScanner.tsx`

Add a new "Live Camera" mode alongside the existing "Take Photo" and "Upload" buttons:
- Open `navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })` to access the rear camera
- Display the live feed in a `<video>` element with a viewfinder overlay (guidelines for page alignment)
- "Capture" button grabs a frame via a hidden `<canvas>`, converts to Blob, and feeds it into the existing `handleScan` flow
- Camera permission handling with clear error messages
- Toggle between front/rear camera
- Flash indicator (if `torch` constraint is supported)
- Auto-close camera after capture

No edge function changes needed -- the captured frame becomes a File object that goes through the same `drishti-scan` endpoint.

### Feature 2: Multi-Page Notebook Scanning

**Modify**: `src/components/dashboard/DrishtiScanner.tsx`

- Add a "multi-page mode" toggle
- When enabled, each photo/capture adds to a page queue (array of File objects with previews)
- Thumbnail strip showing all captured pages with page numbers
- Tap to preview, long-press to delete, drag to reorder
- "Analyze All Pages" button sends all images in one request
- Results show per-page analysis with a page navigator

**Modify**: `supabase/functions/drishti-scan/index.ts`

- Accept multiple files in the FormData (file_0, file_1, ... or multiple "file" entries)
- Upload all images to storage under a batch folder
- Include all images as separate image_url entries in the VLM messages array
- Enhanced system prompt: "You are analyzing a multi-page notebook. Analyze each page's work in sequence. Number your analysis by page."
- Store results with a `batch_id` linking related scan events
- Return array of per-page results

**Database**: Add `batch_id` (uuid, nullable) column to `drishti_scan_events` to group multi-page scans.

### Feature 3: Handwriting Profile (Prompt-Based Adaptation)

**Database**: New table `student_handwriting_profiles` with columns:
- `id` (uuid PK)
- `student_id` (uuid, unique)
- `handwriting_notes` (text) -- AI-generated observations about the student's writing style
- `common_confusions` (jsonb) -- e.g., `[{"char": "7", "looks_like": "1"}, {"char": "t", "looks_like": "l"}]`
- `sample_count` (integer) -- how many scans have contributed to this profile
- `created_at`, `updated_at`

**Modify**: `supabase/functions/drishti-scan/index.ts`

After each successful scan, if transcription is available:
1. Fetch the student's existing handwriting profile
2. If sample_count < 10 (learning phase), append a secondary VLM call (using the cheaper `gemini-2.5-flash-lite`) that asks: "Based on this transcription and the original image, note any distinctive handwriting characteristics (letter formations, number styles, spacing patterns). Return JSON."
3. Merge new observations into the profile
4. On subsequent scans, include the handwriting profile in the system prompt context: "This student's known handwriting characteristics: [notes]. Use this to improve transcription accuracy."

This is honest prompt engineering, not model training. It genuinely improves accuracy over time by giving the VLM personalized context.

### Feature 4: Offline Queue (Honest Offline-Tolerant Mode)

**Modify**: `src/components/dashboard/DrishtiScanner.tsx`

- Detect online/offline status with `navigator.onLine` and `online`/`offline` events
- When offline:
  - Allow camera capture and store images in IndexedDB via a simple wrapper
  - Show "Queued for analysis" badge on each captured image
  - Display cached results from previous scans (stored in localStorage)
- When back online:
  - Auto-process queued images sequentially
  - Show progress: "Processing 2 of 5 queued scans..."
  - Toast notification when all queued scans complete

No edge function changes needed -- queued images use the same `drishti-scan` endpoint when connectivity returns.

---

## Files Created

1. None (all changes are to existing files)

## Files Modified

1. `src/components/dashboard/DrishtiScanner.tsx` -- Major rewrite: add live camera, multi-page queue, offline queue, handwriting profile display
2. `supabase/functions/drishti-scan/index.ts` -- Multi-image support, handwriting profile fetch/update

## Database Migration

1. Add `batch_id` column to `drishti_scan_events`
2. Create `student_handwriting_profiles` table

## What This Honestly Does NOT Include

- **Custom OCR model training**: Not possible in this stack. Gemini's native vision is the OCR layer and it cannot be customized per-student at the model level.
- **True offline analysis**: The AI model cannot run in the browser. Offline mode means "capture now, analyze later."
- **Continuous live video analysis**: Each frame analysis costs credits and takes 2-3 seconds. Live analysis means "preview + manual capture", not streaming video analysis.

