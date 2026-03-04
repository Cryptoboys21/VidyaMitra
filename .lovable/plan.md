

# Drishti API & LearningDNA -- Licensing Readiness & Documentation Plan

## Critical Bug Found

**The Drishti-to-DNA integration is broken.** The `drishti-scan` function (line 594) sends:
```json
{ "student_id": "...", "event_type": "error_pattern", "event_data": {...} }
```
But `learning-dna-engine` expects:
```json
{ "action": "update", "student_id": "...", "event": { "event_type": "error_pattern", "event_data": {...} } }
```
The call hits the `default` switch case every time and returns "Invalid action". DNA never updates from Drishti scans. This must be fixed.

---

## What Exists Today vs What Licensing Requires

### Current State
- 3 Drishti edge functions (`drishti-scan`, `drishti-result`, `drishti-history`) -- all tightly coupled to VidyaMitra's auth, storage bucket, and database tables
- 1 LearningDNA engine with 10 actions -- also tightly coupled to VidyaMitra's `student_learning_dna` table
- No API key-based authentication for external consumers
- No rate limiting per institute/tenant
- No usage tracking or billing hooks
- No documentation page
- No multi-tenant data isolation

### What Licensing Requires
1. **API Key authentication** -- institutes must authenticate with an API key, not a VidyaMitra user JWT
2. **Tenant isolation** -- each institute's student data must be scoped and isolated
3. **Rate limiting & usage metering** -- track API calls per tenant for billing
4. **Public documentation page** -- interactive docs showing endpoints, request/response schemas, code examples
5. **Webhook support** -- optional callbacks when scans complete (for async integration)

---

## Implementation Plan

### Phase 1: Fix the Broken DNA Integration
**File**: `supabase/functions/drishti-scan/index.ts` (lines 594-607)

Change the DNA engine call body from flat `event_type`/`event_data` to the correct nested structure:
```json
{
  "action": "update",
  "student_id": "...",
  "event": {
    "event_type": "error_pattern",
    "event_source": "drishti_scan",
    "subject": "...",
    "topic": "...",
    "event_data": { ... }
  }
}
```

### Phase 2: API Key Authentication Layer
**New table**: `api_keys`
- `id`, `institute_id` (FK to institutes), `key_hash` (SHA-256 of the key), `key_prefix` (first 8 chars for display), `name`, `permissions` (jsonb: which APIs are allowed), `rate_limit_per_minute`, `is_active`, `created_at`, `expires_at`, `last_used_at`
- RLS: only institute owners can read their own keys; service role for validation

**New table**: `api_usage_logs`
- `id`, `api_key_id`, `endpoint`, `student_external_id`, `request_timestamp`, `response_status`, `latency_ms`, `tokens_used`
- Used for billing and analytics

**New edge function**: `api-key-validator` (shared utility)
- Validates `X-API-Key` header against `api_keys` table
- Returns institute context (id, permissions, rate limits)
- Logs usage to `api_usage_logs`

### Phase 3: Public API Gateway Functions
Create new edge functions that wrap existing internal functions with API key auth and tenant isolation:

**`api/drishti-scan`** -- Public Drishti scan endpoint
- Auth: API key (not JWT)
- Input: multipart form (same as internal) + `student_external_id` (institute's own student ID)
- Maps external student ID to internal via `api_student_mappings` table
- Calls existing `drishti-scan` logic internally
- Returns same structured response

**`api/drishti-history`** -- Public scan history
- Auth: API key
- Scoped to institute's students only

**`api/learning-dna`** -- Public DNA engine
- Auth: API key
- Exposes: `get_dna`, `get_top_5`, `get_context`, `update`, `get_stats`
- Scoped to institute's students

**New table**: `api_student_mappings`
- `institute_id`, `external_student_id` (string -- institute's ID), `internal_student_id` (uuid -- our system), unique constraint on (institute_id, external_student_id)

### Phase 4: Rate Limiting & Usage Metering
- Implement sliding window rate limiting in the API key validator using `api_usage_logs` count queries
- Track per-endpoint usage for billing dashboards
- Return `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers

### Phase 5: Documentation Page
**New route**: `/docs/api` 
**New page component**: `src/pages/ApiDocs.tsx`

Interactive documentation page with:
- **Overview**: What Drishti and LearningDNA are, how they work together
- **Authentication**: How to get and use API keys
- **Endpoints reference**: Each endpoint with method, URL, request schema, response schema, example curl commands
- **Code examples**: JavaScript/Python integration snippets
- **Error codes**: Comprehensive error reference
- **Rate limits**: Explanation of limits per plan

Endpoints documented:
1. `POST /api/drishti-scan` -- Scan handwritten work
2. `GET /api/drishti-history` -- Get scan history for a student
3. `GET /api/drishti-result` -- Get single scan result
4. `POST /api/learning-dna` -- All DNA actions (get_dna, get_top_5, update, etc.)

The page will use tabs for each endpoint, collapsible JSON schema blocks, and copy-to-clipboard for code examples. No fake interactive playground -- just accurate static documentation with real schemas pulled from the actual tool definitions in the codebase.

### Phase 6: Admin API Key Management UI
Add to the existing Admin/Institute dashboard:
- Create/revoke API keys
- View usage analytics (calls per day, latency p50/p95, error rates)
- Set rate limits per key
- View student mapping table

---

## Database Changes Summary

| Table | Purpose |
|---|---|
| `api_keys` | Store hashed API keys per institute |
| `api_usage_logs` | Track every API call for billing |
| `api_student_mappings` | Map institute student IDs to internal UUIDs |

## Edge Function Changes Summary

| Function | Change |
|---|---|
| `drishti-scan` | Fix DNA engine call body structure (critical bug) |
| `api/drishti-scan` | New -- public API wrapper |
| `api/drishti-history` | New -- public API wrapper |
| `api/learning-dna` | New -- public API wrapper |

## Frontend Changes Summary

| File | Change |
|---|---|
| `src/pages/ApiDocs.tsx` | New -- documentation page |
| `src/App.tsx` | Add `/docs/api` route |

---

## Honest Limitations

- **API key generation**: Keys are generated server-side and shown once. We hash them (SHA-256) before storage -- this is standard practice but means lost keys cannot be recovered, only revoked and re-created.
- **Rate limiting precision**: Sliding window via DB queries has ~1s granularity. For sub-second precision, a Redis-based solution would be needed (not available in current stack).
- **Billing integration**: Usage metering is tracked but actual payment collection requires a payment gateway integration (Stripe/Razorpay) which is a separate feature.

