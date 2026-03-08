

# Fix: Drishti Scanner Not Working

## Root Cause

The Drishti scanner crashes due to a **Radix UI Select bug**: `<SelectItem value="">` is invalid — Radix Select does not allow empty string values. This causes the entire component to fail to render or crash on interaction.

## Evidence

- Edge function is deployed and responding (returns 401 without auth — correct behavior)
- All required database tables exist (`drishti_scan_events`, `drishti_dna_logs`, `student_handwriting_profiles`)
- No edge function logs means no requests are reaching it — the frontend is crashing before any API call
- Line 367: `<SelectItem value="">Auto-detect</SelectItem>` — this is the crash point

## Fix

**File**: `src/components/dashboard/DrishtiScanner.tsx`

1. Change `<SelectItem value="">` to `<SelectItem value="auto-detect">` 
2. Update the `onValueChange` handler to treat `"auto-detect"` as empty string internally
3. Update the metadata logic so `"auto-detect"` doesn't get sent as the subject

This is a single-file, ~5-line fix.

