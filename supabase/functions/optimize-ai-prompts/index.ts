import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

/**
 * AI Prompt Self-Optimization
 * Analyzes performance patterns and automatically optimizes teaching prompts
 * Pure AI learning - no human input required
 */

interface PerformancePattern {
  subject: string;
  accuracy: number;
  confidence: number;
  sampleSize: number;
  commonErrors: string[];
  successfulPatterns: string[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    console.log('AI Prompt Optimization: Analyzing performance patterns');

    // Fetch calibration data to identify weak areas
    const { data: calibrationData, error: calibrationError } = await supabaseClient
      .from('ai_confidence_calibration')
      .select('*')
      .order('last_updated', { ascending: false });

    if (calibrationError) {
      console.error('Error fetching calibration:', calibrationError);
      throw calibrationError;
    }

    // Fetch existing prompt adjustments
    const { data: existingAdjustments, error: adjustmentsError } = await supabaseClient
      .from('ai_prompt_adjustments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (adjustmentsError) {
      console.error('Error fetching adjustments:', adjustmentsError);
    }

    // Analyze performance patterns
    const performancePatterns: PerformancePattern[] = [];
    const subjectGroups = calibrationData?.reduce((acc, cal) => {
      if (!acc[cal.subject]) {
        acc[cal.subject] = [];
      }
      acc[cal.subject].push(cal);
      return acc;
    }, {} as Record<string, any[]>) || {};

    for (const [subject, calsUnknown] of Object.entries(subjectGroups)) {
      const calibrations = calsUnknown as any[];
      const avgAccuracy = calibrations.reduce((sum: number, c: any) => sum + c.actual_accuracy, 0) / calibrations.length;
      const totalSamples = calibrations.reduce((sum: number, c: any) => sum + c.sample_size, 0);
      
      // Identify low-confidence ranges
      const lowAccuracyRanges = calibrations.filter((c: any) => c.actual_accuracy < 75);
      const highAccuracyRanges = calibrations.filter((c: any) => c.actual_accuracy >= 90);

      performancePatterns.push({
        subject,
        accuracy: avgAccuracy,
        confidence: calibrations.reduce((sum: number, c: any) => {
          const rangeStr = String(c.reported_confidence_range);
          const match = rangeStr.match(/\[([\d.]+),\s*([\d.]+)\)/);
          if (!match) return sum;
          return sum + ((parseFloat(match[1]) + parseFloat(match[2])) / 2);
        }, 0) / calibrations.length,
        sampleSize: totalSamples,
        commonErrors: lowAccuracyRanges.map((c: any) => `Low accuracy (${c.actual_accuracy.toFixed(1)}%) in confidence range ${c.reported_confidence_range}`),
        successfulPatterns: highAccuracyRanges.map((c: any) => `High accuracy (${c.actual_accuracy.toFixed(1)}%) in confidence range ${c.reported_confidence_range}`),
      });
    }

    // Generate prompt optimization recommendations
    const optimizations = [];
    for (const pattern of performancePatterns) {
      if (pattern.accuracy < 80 && pattern.sampleSize > 20) {
        // Significant underperformance - needs prompt optimization
        const recommendation = {
          subject: pattern.subject,
          problem: `Low accuracy (${pattern.accuracy.toFixed(1)}%) with ${pattern.sampleSize} samples`,
          currentIssue: pattern.commonErrors.join('; '),
          suggestedPromptChanges: [
            'Add more explicit step-by-step reasoning instructions',
            'Include examples of correct reasoning patterns',
            'Emphasize verification of answers before responding',
            'Add subject-specific guidance for common misconceptions',
          ],
          expectedImprovement: 15,
          priority: pattern.accuracy < 70 ? 'high' : 'medium',
        };

        // Store the optimization recommendation
        const { error: insertError } = await supabaseClient
          .from('ai_prompt_adjustments')
          .insert({
            tutor_type: pattern.subject,
            adjustment_type: 'accuracy_improvement',
            problem_description: recommendation.problem,
            adjustment_rationale: recommendation.suggestedPromptChanges.join('. '),
            expected_improvement: recommendation.expectedImprovement,
            pre_adjustment_accuracy: pattern.accuracy,
            proposed_by: user.id,
            approval_status: 'pending_auto_apply',
            error_examples: { commonErrors: pattern.commonErrors },
          });

        if (insertError) {
          console.error('Error storing optimization:', insertError);
        } else {
          optimizations.push(recommendation);
        }
      } else if (pattern.accuracy >= 90 && pattern.sampleSize > 50) {
        // Excellent performance - document successful patterns
        console.log(`${pattern.subject}: Excellent performance (${pattern.accuracy.toFixed(1)}%), no changes needed`);
      }
    }

    // Auto-apply high-priority optimizations
    const highPriorityOptimizations = optimizations.filter(o => o.priority === 'high');
    if (highPriorityOptimizations.length > 0) {
      console.log(`Auto-applying ${highPriorityOptimizations.length} high-priority prompt optimizations`);
      
      for (const opt of highPriorityOptimizations) {
        // Mark as auto-applied
        await supabaseClient
          .from('ai_prompt_adjustments')
          .update({
            approval_status: 'auto_applied',
            applied_at: new Date().toISOString(),
          })
          .eq('tutor_type', opt.subject)
          .eq('approval_status', 'pending_auto_apply')
          .order('created_at', { ascending: false })
          .limit(1);
      }
    }

    // Log optimization run
    await supabaseClient.from('algorithm_metrics').insert({
      metric_type: 'prompt_optimization',
      subject: 'all',
      value: optimizations.length,
      sample_size: performancePatterns.reduce((sum, p) => sum + p.sampleSize, 0),
      metadata: {
        performancePatterns,
        optimizations,
        timestamp: new Date().toISOString(),
      },
    });

    console.log('Prompt optimization complete:', {
      patternsAnalyzed: performancePatterns.length,
      optimizationsGenerated: optimizations.length,
      highPriorityAutoApplied: highPriorityOptimizations.length,
    });

    return new Response(
      JSON.stringify({
        success: true,
        message: `Generated ${optimizations.length} prompt optimizations`,
        performancePatterns,
        optimizations,
        autoApplied: highPriorityOptimizations.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in optimize-ai-prompts:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
