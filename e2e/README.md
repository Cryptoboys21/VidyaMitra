# E2E Test Suite (Playwright)

Covers the critical end-to-end journeys against the **live deployed backend**:

1. **01-signup-and-subscription-init** — anonymous → signup → profile row → free subscription auto-init via `check-quota`.
2. **02-syllabus-upload** — student textbook seeded from a verified curriculum reference.
3. **03-tutor-chat** — `chat-with-tutor` auth gate, conversation creation, and IDOR regression (student B cannot read student A's conversation).
4. **04-mastery-test** — `submit_mastery_answer_atomic`: happy path, duplicate-question rejection, score + topic mastery flip on completion.
5. **05-educoin-earn-redeem** — `award_educoins` monthly 2000-cap + `redeem_educoins` 500-min + wallet summary.
6. **06-parent-report** — parent link request → student approval via `approve_parent_link` → cross-student rejection.

## Setup

```bash
bun add -d @playwright/test            # already installed
bunx playwright install chromium       # one-time browser binary
```

## Required environment variables

| Var | Purpose |
|---|---|
| `E2E_BASE_URL` | Preview/published app URL (e.g. `https://tutorai-flow.lovable.app`) |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | Anon key (for client sign-up/sign-in) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (for seeding/cleanup). **Never bundle into the client.** |
| `E2E_TEST_EMAIL_DOMAIN` | Optional, defaults to `e2e.test` |

## Run

```bash
bunx playwright test                   # all
bunx playwright test e2e/04-mastery-test.spec.ts
bunx playwright test --ui              # interactive
bunx playwright show-report            # last HTML report
```

## Design notes (read before extending)

- **Backend-direct over UI-driven.** Most assertions hit RPCs / edge functions
  rather than scripting the dashboard. Reason: the dashboard is in active
  development and brittle selectors would generate false negatives. Tutor
  output, OCR upload, and Razorpay payments are AI/3rd-party non-deterministic
  flows and are intentionally **not** asserted token-for-token.
- **Each spec creates and tears down its own auth users** under
  `*@e2e.test`. The `deleteUser` helper cascade-cleans owned rows in app
  tables before deleting the auth user, so failed tests do not leave residue
  that violates FK constraints on retry.
- **Sequential workers (`workers: 1`).** The educoin spec mutates monthly
  caps; running parallel students against the same month would still be
  safe (each user has their own wallet) but sequential keeps logs readable.
- **Rate limits.** The tutor spec accepts 200 / 429 / 503 because Lovable AI
  Gateway can throttle. CI re-runs (2x retries) absorb transient throttles.

## What is NOT covered (be honest)

- Real Razorpay checkout (requires sandbox merchant + manual card entry).
- Voice mode (browser microphone permission cannot be granted headlessly).
- Drishti OCR transcription quality (AI output, evaluated manually).
- AI tutor pedagogical adherence (Socratic, no-direct-answers) — requires
  human eval.
- Mobile / i18n / accessibility — separate audits.

If a test fails after a backend migration, **start with the SQL function
signature**: `award_educoins`, `redeem_educoins`, `submit_mastery_answer_atomic`,
`approve_parent_link`, and `increment_question_count` are the load-bearing
RPCs this suite depends on.
