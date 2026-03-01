

# Drishti API: Already Implemented -- One Fix Needed

## Current State

The Drishti API was fully built in the previous conversation. Here is what already exists:

- **Database**: `drishti_scan_events` and `drishti_dna_logs` tables with RLS policies (migration applied)
- **Storage**: `drishti-scans` bucket (confirmed in storage config)
- **Edge Functions**: `drishti-scan/index.ts`, `drishti-result/index.ts`, `drishti-history/index.ts` -- all created with full logic
- **Frontend**: `DrishtiScanner.tsx` component integrated into `StudentDashboard.tsx` as a "Drishti" tab
- **Dashboard Integration**: Parent dashboard has "Notebook" tab with `ParentNotebookAnalysis.tsx`, sidebar has Drishti nav item

## The One Fix

The three Drishti edge functions are **not registered** in `supabase/config.toml`. Without config entries, they will not deploy. This is the only change needed:

**File Modified**: `supabase/config.toml`

Add these three entries:
```toml
[functions.drishti-scan]
verify_jwt = false

[functions.drishti-result]
verify_jwt = false

[functions.drishti-history]
verify_jwt = false
```

All three use `verify_jwt = false` because they handle authentication manually in code (extracting Bearer token and calling `auth.getUser(token)` -- the established pattern in this project).

No other changes are needed. The implementation is complete.

