// Regression test: ensures increment_question_count is free of ambiguous-column
// errors and enforces the limit cap under parallel load.
import "https://deno.land/std@0.224.0/dotenv/load.ts";
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL") ?? Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;

Deno.test("increment_question_count: no ambiguous-column errors and cap enforced under 50 parallel calls", async () => {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/regression-increment-quota`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${ANON}`, "apikey": ANON },
  });
  const body = await res.json();
  console.log("regression report:", JSON.stringify(body, null, 2));

  assertEquals(body.ambiguous_column_errors, 0, "must have zero ambiguous-column errors");
  assert(body.checks?.no_rpc_errors, "must have zero RPC errors");
  assert(body.checks?.exact_cap_enforcement, "exactly LIMIT calls must be allowed, rest denied");
  assert(body.checks?.no_counter_overshoot, "questions_used must equal questions_limit (no overshoot)");
  assertEquals(body.pass, true);
});
