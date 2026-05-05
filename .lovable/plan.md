# Realtime Streaming Load Test — Plan

## Goal

Run a lightweight, honest concurrency test against the project's realtime + atomic-write paths to surface race conditions, dropped messages, or lost writes. Report numbers, not vibes.

## Honest scope (what this test can and cannot prove)

**Can prove:**
- Whether N concurrent Realtime subscribers all receive the same broadcast events
- Whether atomic RPCs (`submit_mastery_answer_atomic`, `award_educoins`, `increment_question_count`) hold under parallel callers (no double-counting, no lost updates)
- Whether RLS blocks cross-user reads under load
- Approximate p50/p95 latency for a single edge function under modest concurrency

**Cannot prove (out of scope for "lightweight"):**
- Production-scale load (1000s of users) — sandbox + free Cloud tier won't survive that
- Long-duration soak behavior (memory leaks, connection churn over hours)
- Real browser WebSocket behavior across flaky mobile networks

## Test design

Single Deno script at `supabase/functions/_loadtest/realtime_stress_test.ts` (not deployed — invoked via `supabase--test_edge_functions` with the test-runner). Three test cases:

### Test 1 — Realtime fan-out (no dropped messages)
- Create a dedicated `loadtest_broadcast` table with permissive RLS for one synthetic test user
- Spawn **20 concurrent Realtime subscribers** on the same channel
- A 21st client INSERTs **50 messages** with monotonically increasing `seq` numbers, 50ms apart
- Each subscriber records every payload it receives
- Assert: every subscriber received all 50 seq numbers in order, zero gaps, zero duplicates
- Report: per-subscriber received count, max delivery latency, any gaps

### Test 2 — Atomic RPC race (no double-counting)
- Use `increment_question_count` (already row-locked with `FOR UPDATE`) on a test subscription row with `questions_limit = 100`
- Fire **50 parallel calls** via `Promise.all`
- Assert: exactly 50 rows incremented, `questions_used` ends at 50, no call exceeded the limit incorrectly
- Repeat with limit = 30, fire 50 calls — assert exactly 30 succeed, 20 are rejected, no overshoot

### Test 3 — Mastery answer submission race
- Create a synthetic mastery test session with `total_questions = 10`
- Fire **10 parallel** `submit_mastery_answer_atomic` calls with distinct `question_id`s
- Assert: all 10 inserts succeed, final `questions_answered = 10`, `status = 'completed'` exactly once, no duplicate answer rows
- Then fire 5 parallel duplicate submissions for the same `question_id` — assert only one wins, others return `'Question already answered'`

## Cleanup

A teardown step deletes the test user's rows and the `loadtest_broadcast` table at the end. No production data touched.

## Deliverables

A short report with:
- Pass/fail per test
- Concrete numbers (received counts, final counters, latency p50/p95)
- Any anomalies found, with the offending RPC/policy named
- An honest verdict: "no races detected at this concurrency" vs. "race detected — here's the evidence"

## Required mode switch

This is implementation work (creating a migration for the test table, writing the test file, running it, then dropping the table). I need default mode to execute. Approve to proceed.
