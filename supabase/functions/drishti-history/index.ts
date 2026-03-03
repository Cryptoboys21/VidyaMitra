import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await anonClient.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const studentId = url.searchParams.get("student_id") || user.id;
    const classroomId = url.searchParams.get("classroom_id");
    const subjectFilter = url.searchParams.get("subject");
    const limit = parseInt(url.searchParams.get("limit") || "20");
    const offset = parseInt(url.searchParams.get("offset") || "0");

    const serviceClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Issue 6: Mark stale "processing" events (older than 5 min) as "failed"
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    await serviceClient
      .from("drishti_scan_events")
      .update({ status: "failed" })
      .eq("status", "processing")
      .lt("created_at", fiveMinAgo);

    // Build query
    let query = serviceClient
      .from("drishti_scan_events")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (classroomId) {
      query = query.eq("classroom_id", classroomId);
    } else {
      query = query.eq("student_id", studentId);
    }

    if (subjectFilter) {
      query = query.eq("subject", subjectFilter);
    }

    // Exclude processing status for non-owner queries
    query = query.neq("status", "processing");

    const { data: scans, error: scansError } = await query;
    if (scansError) throw scansError;

    // Get error pattern distribution
    const { data: patterns } = await serviceClient
      .from("drishti_scan_events")
      .select("concept_tag, mapped_dna_point_name")
      .eq("student_id", studentId)
      .eq("status", "error_found")
      .not("concept_tag", "is", null);

    // Aggregate error patterns
    const patternCounts: Record<string, number> = {};
    (patterns || []).forEach((p: any) => {
      const tag = p.concept_tag;
      patternCounts[tag] = (patternCounts[tag] || 0) + 1;
    });

    // Sort by frequency
    const topPatterns = Object.entries(patternCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([tag, count]) => ({ conceptTag: tag, count }));

    // Get summary stats
    const { count: totalScans } = await serviceClient
      .from("drishti_scan_events")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId)
      .neq("status", "processing");

    const { count: correctCount } = await serviceClient
      .from("drishti_scan_events")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId)
      .eq("status", "correct");

    return new Response(
      JSON.stringify({
        scans: scans || [],
        summary: {
          totalScans: totalScans || 0,
          correctScans: correctCount || 0,
          errorRate: totalScans ? ((totalScans - (correctCount || 0)) / totalScans * 100).toFixed(1) : "0",
        },
        topErrorPatterns: topPatterns,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Drishti history error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
