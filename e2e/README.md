# E2E Playwright Suite

End-to-end journey tests covering signup → tutor chat → mastery test →
EduCoin wallet → parent link. **No service-role key required** — users
are created through the public `supabase.auth.signUp` endpoint, exactly
as the real UI does, and every read/write runs under that user's JWT
through RLS.

## Required env vars

```bash
export E2E_BASE_URL="https://tutorai-flow.lovable.app"
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_ANON_KEY="<publishable / anon key>"
# Optional:
export E2E_TEST_EMAIL_DOMAIN="e2e.test"
```

## Run

```bash
npx playwright install chromium
npx playwright test --reporter=list
```

## Skips you may see

- **"Sign-up flow blocked (likely email confirmation)."**
  The project requires email confirmation for the test domain. Either
  enable auto-confirm in Cloud → Users → Auth Settings, or whitelist the
  `e2e.test` domain.
- **"Edge function returned 429 / 503"** — AI rate limit / quota; the
  spec skips rather than fail on infra noise.
- **"No verified curriculum_textbook_references rows available"** — the
  syllabus journey needs at least one verified reference seeded.

## Why no service-role key

The platform follows a zero-trust client model: grading, EduCoin awards,
mastery scoring, and parent-link creation are all gated to `service_role`
inside edge functions. Tests that need to assert those internal flows live
as Deno tests next to their edge function
(`supabase/functions/<fn>/*_test.ts`), where the service role is available
through the function runtime — never shipped to a client or CI runner.

This suite therefore exercises only the public surface: the same RPCs,
edge functions, and RLS rules a real signed-in user can reach.
