

# Drishti Implementation Audit -- Verified Status

## What IS Working (Confirmed)

1. **Database schema**: All 3 tables exist with correct columns (`drishti_scan_events`, `student_handwriting_profiles`, `drishti_dna_logs`)
2. **RLS policies**: Properly configured -- students read own data, service role has full access, parents/teachers/institute owners have appropriate read access
3. **Storage bucket**: `drishti-scans` exists with read/upload policies scoped to user folders
4. **Edge functions**: All 3 registered in config.toml with `verify_jwt = false` (validated in code)
5. **`updated_at` trigger**: Confirmed -- TWO triggers exist on `student_handwriting_profiles` (both calling `update_updated_at()`) -- this is redundant but harmless
6. **Auth pattern**: Uses `anonClient.auth.getUser(token)` correctly in all 3 edge functions
7. **Parallel uploads**: `Promise.all` for image uploads + handwriting profile fetch -- confirmed in code
8. **Retry logic**: `callAIWithRetry` with exponential backoff for 500-level errors -- confirmed
9. **Direct fetch for DNA engine**: Uses `fetch()` with service role key instead of `supabase.functions.invoke()` -- confirmed
10. **Camera toggle fix**: `wasActiveRef` pattern with useEffect restart -- confirmed working
11. **JPEG quality**: Set to 0.95 -- confirmed
12. **Low resolution warning**: Checks `videoWidth < 1280` -- confirmed
13. **Offline queue**: IndexedDB-based with `performScanRequest` extraction -- confirmed, no recursive state bug
14. **System prompts**: Include cursive, multi-script, disambiguation instructions -- confirmed
15. **Handwriting profile**: Learning phase (first 10 scans), merge logic, prompt injection -- confirmed
16. **Multi-page**: `batch_id` grouping, sequential page labels in VLM context -- confirmed
17. **Error page fallback**: Defaults to page 1 if AI omits `error_page` in multi-page scan -- confirmed

## Issues Found (Real Gaps)

### Issue 1: Duplicate `updated_at` triggers (Minor)

Two triggers do the same thing on `student_handwriting_profiles`. Not a bug, but messy.

**Fix**: Drop the redundant one via migration.

### Issue 2: History endpoint returns flat `scans` but frontend expects specific shape

The `drishti-history` endpoint returns full scan objects. The frontend `ScanHistoryItem` interface expects `is_correct`, `socratic_hint`, `concept_tag`, `confidence`, `processing_latency_ms`. These all exist in the DB columns, so the data flows correctly. However, the frontend does NOT use `summary` or `topErrorPatterns` from the history response -- this data is fetched but wasted.

**Fix**: Either display error pattern analytics in the history tab or remove the extra queries from the endpoint to reduce latency.

### Issue 3: No `drishti_dna_logs` INSERT policy for service role writes

The service role policy uses `(auth.jwt() ->> 'role') = 'service_role'` which works for the service role client. Confirmed working -- not an issue.

### Issue 4: `processOfflineQueue` doesn't show results to user

When processing queued scans, `performScanRequest` returns results but they're discarded (line 263). The user sees "All queued scans processed!" but never sees the actual analysis results for any queued scan.

**Fix**: Store queue processing results and let users browse them, OR after processing, auto-navigate to history tab so they can see results there.

### Issue 5: No `updated_at` column on `drishti_scan_events`

The scan events table has `created_at` but no `updated_at`. When the edge function updates status from "processing" to "correct"/"error_found", there's no timestamp tracking when the update happened. This makes it impossible to distinguish stale "processing" entries from active ones.

**Fix**: Add `updated_at` column with trigger to `drishti_scan_events`.

### Issue 6: Stale "processing" scan events never cleaned up

If the edge function crashes after creating scan events but before updating them, they stay as "processing" forever. The history endpoint filters these out (`neq("status", "processing")`), so they're invisible but accumulate.

**Fix**: Add cleanup logic -- either a scheduled function or a check in the history endpoint that marks "processing" events older than 5 minutes as "failed".

### Issue 7: Memory leak in preview URLs

In `DrishtiScanner.tsx`, `handleFileSelect` creates `URL.createObjectURL(file)` for multi-page previews (line 186), but these are never revoked. Same in `handleCameraCapture`. In `useOfflineQueue.ts`, `loadQueue` creates object URLs (line 62) that are never cleaned up.

**Fix**: Call `URL.revokeObjectURL()` when pages are removed and on component unmount.

### Issue 8: `base64` encoding is memory-intensive for large images

In `uploadImageToStorage`, the entire image is read into an ArrayBuffer, uploaded, then converted to base64 using string concatenation (line 203-205). For a 5MB image, this creates a ~6.7MB base64 string. With 5+ multi-page images, this is ~33MB of base64 strings held in memory simultaneously.

**Mitigation**: This is acceptable for the current max of 20 images, but worth noting. No fix needed now.

### Issue 9: `scan_event` insert is sequential, not parallel

Lines 436-461: scan events for multi-page are inserted in a sequential for-loop. These could be parallelized.

**Fix**: Use `Promise.all` for scan event inserts.

### Issue 10: History tab error pattern data is unused

The `drishti-history` endpoint computes `topErrorPatterns` and `summary` statistics, but the frontend history tab only renders `scans`. This is wasted computation and a missed feature.

**Fix**: Add a summary card in the history tab showing total scans, accuracy rate, and top error patterns.

---

## Implementation Plan

### Database Migration
- Drop duplicate trigger on `student_handwriting_profiles`
- Add `updated_at` column + trigger to `drishti_scan_events`

### Edge Function: `drishti-scan/index.ts`
- Parallelize scan event inserts with `Promise.all`

### Frontend: `DrishtiScanner.tsx`
- Add `URL.revokeObjectURL()` cleanup for page previews (on remove + unmount)
- After offline queue processing, switch to history tab and reload history so users see results
- Add history summary card showing accuracy rate and top error patterns from the API response

### Frontend: `useOfflineQueue.ts`
- Revoke object URLs on queue item removal and cleanup

### Edge Function: `drishti-history/index.ts`
- Mark stale "processing" events (older than 5 min) as "failed" before querying

---

## What This Does NOT Fix (Honest Limitations)

- **OCR accuracy** depends on Gemini 2.5 Pro's vision capabilities. We maximize it with high-quality capture (0.95 JPEG, 1280px minimum, cursive-aware prompts, handwriting profiles) but cannot exceed what the model provides.
- **Latency floor** is 3-5 seconds for the VLM inference call. All surrounding operations are already parallelized.
- **The duplicate trigger** is harmless -- both execute the same function. Removing it is cleanup, not a bug fix.

