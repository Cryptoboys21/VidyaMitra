import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Decay configuration
const DECAY_THRESHOLD_DAYS = 30;  // Start decay after 30 days of inactivity
const DECAY_RATE = 0.02;          // 2% decay per day after threshold
const MIN_CONFIDENCE = 0.5;        // Don't decay below neutral
const MAX_DECAY_PER_RUN = 0.1;     // Maximum 10% decay per run (prevents over-correction)

interface PatternCategory {
  name: string;
  column: string;
}

const PATTERN_CATEGORIES: PatternCategory[] = [
  { name: 'cognitive', column: 'cognitive_patterns' },
  { name: 'error_mastery', column: 'error_mastery_patterns' },
  { name: 'behavioral', column: 'behavioral_patterns' },
  { name: 'affective', column: 'affective_patterns' },
  { name: 'meta_cognitive', column: 'meta_cognitive_patterns' },
  { name: 'performance', column: 'performance_patterns' },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('Starting DNA pattern decay process...');

    // Get all student DNA records that haven't been updated in 30+ days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - DECAY_THRESHOLD_DAYS);

    const { data: staleDNA, error: fetchError } = await supabase
      .from('student_learning_dna')
      .select('*')
      .lt('last_dna_update', thirtyDaysAgo.toISOString());

    if (fetchError) {
      throw new Error(`Failed to fetch stale DNA: ${fetchError.message}`);
    }

    if (!staleDNA || staleDNA.length === 0) {
      console.log('No DNA records require decay.');
      return new Response(JSON.stringify({
        success: true,
        message: 'No DNA records require decay',
        processed: 0
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    console.log(`Found ${staleDNA.length} DNA records requiring decay check`);

    let totalDecayed = 0;
    let patternsDecayed = 0;

    for (const dna of staleDNA) {
      // Calculate days since last update
      const lastUpdate = new Date(dna.last_dna_update);
      const daysSinceUpdate = Math.floor((Date.now() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24));
      const daysOverThreshold = daysSinceUpdate - DECAY_THRESHOLD_DAYS;

      if (daysOverThreshold <= 0) continue;

      // Calculate decay amount (capped)
      const rawDecay = daysOverThreshold * DECAY_RATE;
      const decayAmount = Math.min(rawDecay, MAX_DECAY_PER_RUN);

      console.log(`Processing DNA for student ${dna.student_id}: ${daysSinceUpdate} days since update, decay: ${(decayAmount * 100).toFixed(1)}%`);

      // Get recent activity to exclude actively-used patterns
      const { data: recentEvents } = await supabase
        .from('dna_update_events')
        .select('patterns_changed')
        .eq('student_id', dna.student_id)
        .gte('created_at', thirtyDaysAgo.toISOString());

      // Build set of recently-active patterns (these won't be decayed)
      const activePatterns = new Set<string>();
      if (recentEvents) {
        for (const event of recentEvents) {
          if (event.patterns_changed && Array.isArray(event.patterns_changed)) {
            event.patterns_changed.forEach((p: string) => activePatterns.add(p));
          }
        }
      }

      // Apply decay to each pattern category
      const updates: Record<string, Record<string, number>> = {};
      let studentPatternsDecayed = 0;

      for (const category of PATTERN_CATEGORIES) {
        const patterns = dna[category.column] as Record<string, number>;
        if (!patterns) continue;

        const updatedPatterns: Record<string, number> = { ...patterns };
        let categoryChanged = false;

        for (const [patternName, confidence] of Object.entries(patterns)) {
          // Skip if pattern was recently active
          if (activePatterns.has(patternName)) continue;

          // Skip if already at or below minimum
          if (confidence <= MIN_CONFIDENCE) continue;

          // Apply decay (move toward neutral 0.5)
          const newConfidence = Math.max(MIN_CONFIDENCE, confidence - decayAmount);
          
          if (newConfidence !== confidence) {
            updatedPatterns[patternName] = Math.round(newConfidence * 100) / 100;
            categoryChanged = true;
            studentPatternsDecayed++;
          }
        }

        if (categoryChanged) {
          updates[category.column] = updatedPatterns;
        }
      }

      // Update DNA if any patterns changed
      if (Object.keys(updates).length > 0) {
        const { error: updateError } = await supabase
          .from('student_learning_dna')
          .update({
            ...updates,
            last_dna_update: new Date().toISOString()
          })
          .eq('id', dna.id);

        if (updateError) {
          console.error(`Failed to update DNA for ${dna.student_id}:`, updateError);
        } else {
          totalDecayed++;
          patternsDecayed += studentPatternsDecayed;

          // Log the decay event
          await supabase.from('dna_update_events').insert({
            student_id: dna.student_id,
            event_type: 'pattern_decay',
            event_source: 'decay-dna-patterns-cron',
            patterns_changed: Object.keys(updates),
            confidence_after: updates,
            event_data: {
              days_since_update: daysSinceUpdate,
              decay_amount: decayAmount,
              patterns_decayed: studentPatternsDecayed,
              active_patterns_preserved: activePatterns.size
            }
          });
        }
      }
    }

    // Recalculate top 5 patterns for affected students
    for (const dna of staleDNA) {
      await supabase.rpc('calculate_top_5_patterns', { p_student_id: dna.student_id });
    }

    console.log(`DNA decay complete: ${totalDecayed} students updated, ${patternsDecayed} patterns decayed`);

    return new Response(JSON.stringify({
      success: true,
      message: 'DNA decay process completed',
      students_processed: staleDNA.length,
      students_decayed: totalDecayed,
      patterns_decayed: patternsDecayed
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error: unknown) {
    console.error('DNA decay error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({
      success: false,
      error: errorMessage
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
