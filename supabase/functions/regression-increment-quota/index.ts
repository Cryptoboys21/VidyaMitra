// Regression test runner for increment_question_count RPC.
// Verifies (1) no ambiguous-column errors and (2) limit cap under parallel load.
// Invoke via POST. Returns JSON pass/fail report. Safe: uses synthetic test rows only.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const LIMIT = 30;
  const PARALLEL = 50;
  const report: Record<string, unknown> = {};
  let TEST_USER_ID = "";
  const TEST_EMAIL = `regression-quota-${crypto.randomUUID()}@test.local`;

  try {
    // Create a synthetic auth user (FK target for subscriptions.user_id)
    const { data: created, error: userErr } = await supabase.auth.admin.createUser({
      email: TEST_EMAIL,
      password: crypto.randomUUID() + "Aa1!",
      email_confirm: true,
    });
    if (userErr || !created.user) throw new Error(`user create failed: ${userErr?.message}`);
    TEST_USER_ID = created.user.id;

    // Seed a synthetic subscription row
    const { data: sub, error: insErr } = await supabase
      .from("subscriptions")
      .insert({
        user_id: TEST_USER_ID,
        plan_type: "free",
        questions_limit: LIMIT,
        questions_used: 0,
        status: "active",
      })
      .select()
      .single();
    if (insErr) throw new Error(`seed failed: ${insErr.message}`);

    // Fire PARALLEL concurrent increment calls
    const results = await Promise.all(
      Array.from({ length: PARALLEL }, () =>
        supabase.rpc("increment_question_count", { p_subscription_id: sub.id })
          .then((r) => ({ ok: !r.error, error: r.error?.message, row: r.data?.[0] })),
      ),
    );

    const ambiguous = results.filter((r) =>
      r.error && /ambiguous/i.test(r.error)
    );
    const errors = results.filter((r) => !r.ok);
    const allowed = results.filter((r) => r.ok && r.row?.allowed === true).length;
    const denied = results.filter((r) => r.ok && r.row?.allowed === false).length;

    // Read final counter from DB
    const { data: finalSub } = await supabase
      .from("subscriptions")
      .select("questions_used, questions_limit")
      .eq("id", sub.id)
      .single();

    const noAmbiguous = ambiguous.length === 0;
    const noErrors = errors.length === 0;
    const exactCap = allowed === LIMIT && denied === PARALLEL - LIMIT;
    const noOvershoot = (finalSub?.questions_used ?? 0) === LIMIT;

    report.parallel_calls = PARALLEL;
    report.limit = LIMIT;
    report.allowed_count = allowed;
    report.denied_count = denied;
    report.final_questions_used = finalSub?.questions_used;
    report.ambiguous_column_errors = ambiguous.length;
    report.other_errors = errors.length - ambiguous.length;
    report.error_samples = errors.slice(0, 3).map((e) => e.error);
    report.checks = {
      no_ambiguous_column_errors: noAmbiguous,
      no_rpc_errors: noErrors,
      exact_cap_enforcement: exactCap,
      no_counter_overshoot: noOvershoot,
    };
    report.pass = noAmbiguous && noErrors && exactCap && noOvershoot;

    // Cleanup
    await supabase.from("subscriptions").delete().eq("user_id", TEST_USER_ID);
    if (TEST_USER_ID) await supabase.auth.admin.deleteUser(TEST_USER_ID);

    return new Response(JSON.stringify(report, null, 2), {
      status: report.pass ? 200 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    if (TEST_USER_ID) {
      await supabase.from("subscriptions").delete().eq("user_id", TEST_USER_ID);
      await supabase.auth.admin.deleteUser(TEST_USER_ID);
    }
    return new Response(
      JSON.stringify({ pass: false, error: (e as Error).message, report }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
