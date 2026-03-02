

# Drishti Implementation Audit -- Issues Found

## Current State Summary

The implementation is structurally complete: database tables exist with correct schemas, RLS policies are in place, storage bucket has proper policies, edge functions are registered in config.toml, and the frontend has live camera, multi-page, offline queue, and scan result display. However, there are **real gaps and bugs** that would cause failures or degraded quality in production.

---

## Issues Found

### 1. Missing `updated_at` trigger on `student_handwriting_profiles`

The table has an `updated_at` column but no trigger to auto-update it. When the edge function updates the profile, `updated_at` stays at the initial value forever.

**Fix**: Add a trigger using the existing `update_updated_at` function.

### 2. Edge function uses `supabase.functions.invoke()` internally (line 536)

The `drishti-scan` function calls `supabase.functions.invoke("learning-dna-engine", ...)`. This uses the **service role client** which was created with the service role key -- but `functions.invoke()` from the server SDK sends requests to the edge function URL. This may fail silently or cause auth issues depending on how the learning-dna-engine function validates tokens.

**Fix**: Use direct `fetch()` to the edge function URL with proper authorization header instead of `supabase.functions.invoke()`.

### 3. Camera toggle doesn't restart with new facing mode

In `useLiveCamera.ts`, `toggleFacing` calls `stopCamera()` and updates state, but never calls `startCamera()` again. The comment says "Restart with new facing will happen via useEffect" but the useEffect (line 85-92) only handles cleanup on unmount -- it never restarts the camera.

**Fix**: Add a useEffect that watches `facingMode` and restarts the camera when it changes while active.

### 4. Offline queue processing has a bug -- recursive `handleScan` call

`processOfflineQueue` (line 251-269) calls `handleScan([queuedScans[i].file])` inside a loop. But `handleScan` modifies state (`setScanning`, `setScanResult`) which causes React re-renders during the loop. Also, `queuedScans` is read from state but can change mid-iteration.

**Fix**: Extract the core scan API call into a separate function (`performScanRequest`) that doesn't touch React state. Use that in the queue processor.

### 5. Image quality not optimized for OCR/handwriting recognition

The camera captures at JPEG quality 0.92 (line 64 in `useLiveCamera.ts`). For handwritten text, higher quality and specific image preprocessing would improve recognition:
- No contrast enhancement
- No perspective correction guidance
- No resolution validation (low-res phone cameras will produce poor results)

**Fix**: 
- Increase JPEG quality to 0.95
- Add a minimum resolution check (warn if videoWidth < 1280)
- Add image preprocessing hints in the system prompt (already partially there but can be enhanced)

### 6. System prompt lacks cursive handwriting instructions

The prompt says "analyzing handwritten student work" but gives no specific guidance for cursive, connected letters, or non-Latin scripts. Gemini 2.5 Pro handles cursive well natively, but explicit instructions improve accuracy.

**Fix**: Add explicit cursive/connected handwriting guidance to both system prompts:
- "Handle cursive, semi-cursive, and print handwriting equally"
- "For ambiguous characters, use mathematical/linguistic context to disambiguate"
- "If multiple interpretations exist, choose the one that makes the problem statement valid"

### 7. No image preprocessing or quality feedback to student

If a student uploads a blurry, dark, or rotated image, the AI may produce poor results. There's no client-side quality check.

**Fix**: Add basic client-side image quality checks before upload:
- File size minimum (warn if < 50KB -- likely too compressed)
- Show tips: "Use good lighting", "Hold camera steady", "Ensure page fills the frame"
- The viewfinder overlay already helps with framing

### 8. No retry logic on AI gateway failure

If the Lovable AI gateway returns a 500 or network error, the scan fails permanently. The scan events are marked "failed" with no recovery path.

**Fix**: Add a single retry with exponential backoff for 500-level errors. Keep 429/402 as immediate failures (don't retry rate limits).

### 9. Latency: Sequential image uploads are slow

Images are uploaded sequentially in a for-loop (line 368-371). For multi-page scans with 5+ pages, this adds significant latency.

**Fix**: Upload images in parallel using `Promise.all()`.

### 10. Latency: Handwriting profile fetch happens before AI call

The `fetchHandwritingProfile` call (line 403) blocks the main flow. It should run in parallel with image uploads since they're independent.

**Fix**: Run `fetchHandwritingProfile` in parallel with image uploads.

### 11. Missing error page tracking in multi-page results

The `error_page` field in the tool schema is optional. If the AI doesn't return it for multi-page scans, the frontend shows "Error found" without specifying which page.

**Fix**: Add fallback logic: if `error_page` is null in a multi-page scan, default to page 1 and note it in the hint.

---

## Implementation Plan

### Database Migration
- Add `updated_at` trigger on `student_handwriting_profiles`

### Edge Function: `drishti-scan/index.ts`
- Parallel image uploads (`Promise.all`)
- Parallel handwriting profile fetch (concurrent with uploads)
- Replace `supabase.functions.invoke` with direct `fetch()` for DNA engine
- Add retry logic (1 retry on 500-level AI errors)
- Enhanced system prompts with cursive handwriting instructions
- Fallback `error_page` logic for multi-page scans

### Frontend: `useLiveCamera.ts`
- Fix camera toggle (add useEffect to restart camera on facingMode change)
- Increase JPEG quality to 0.95
- Add minimum resolution warning

### Frontend: `DrishtiScanner.tsx`
- Extract `performScanRequest()` from `handleScan()` for queue processing
- Fix offline queue processor to use the extracted function
- Add image quality tips when no image is selected

### Frontend: System prompt improvements
- Cursive/connected handwriting guidance
- Disambiguation instructions
- Multi-script support mention (Devanagari for Hindi-medium students)

---

## What This Does NOT Fix (Honest Limitations)

- **OCR accuracy is Gemini 2.5 Pro's responsibility.** We cannot "train" or customize the model. The 98% accuracy target depends on image quality and Gemini's native capabilities. Our job is to maximize image quality and provide the best possible prompt context.
- **Latency floor is ~3-5 seconds** for the AI call itself. We can optimize everything around it (parallel uploads, parallel profile fetch) but the VLM inference time is fixed by the gateway.
- **Cursive recognition quality** depends entirely on Gemini's vision model. We add prompt guidance but cannot control the model's internal OCR pipeline.

