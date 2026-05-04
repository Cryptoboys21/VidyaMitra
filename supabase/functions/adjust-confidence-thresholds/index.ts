import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CalibrationData {
  subject: string;
  reported_confidence_range: string;
  actual_accuracy: number;
  sample_size: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    const {
      data: { user },
      error: userError,
    } = await authClient.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    // Service role client for cross-student reads and writes
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify admin role
    const { data: isAdmin } = await supabaseClient.rpc('has_role', {
      _user_id: user.id,
      _role: 'admin',
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Forbidden: admin role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    console.log('Starting automatic confidence threshold adjustment');

    // Fetch latest calibration data
    const { data: calibrations, error: calibrationError } = await supabaseClient
      .from('ai_confidence_calibration')
      .select('*');

    if (calibrationError) {
      console.error('Error fetching calibrations:', calibrationError);
      throw calibrationError;
    }

    if (!calibrations || calibrations.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'No calibration data available for adjustment',
          adjustments: [],
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Group calibrations by subject
    const subjectCalibrations = calibrations.reduce((acc, cal) => {
      if (!acc[cal.subject]) {
        acc[cal.subject] = [];
      }
      acc[cal.subject].push(cal);
      return acc;
    }, {} as Record<string, typeof calibrations>);

    const adjustments = [];

    // Process each subject
    for (const [subject, calsUnknown] of Object.entries(subjectCalibrations)) {
      const cals = calsUnknown as any[];
      // Calculate average calibration gap
      const avgGap = cals.reduce((sum: number, c: any) => {
        const rangeStr = String(c.reported_confidence_range);
        const match = rangeStr.match(/\[([\d.]+),\s*([\d.]+)\)/);
        if (!match) return sum;
        const midpoint = (parseFloat(match[1]) + parseFloat(match[2])) / 2;
        return sum + Math.abs((midpoint * 100) - c.actual_accuracy);
      }, 0) / cals.length;

      const totalSamples = cals.reduce((sum: number, c: any) => sum + c.sample_size, 0);

      // Get current thresholds
      const { data: currentThreshold } = await supabaseClient
        .from('confidence_thresholds')
        .select('*')
        .eq('subject', subject)
        .single();

      if (!currentThreshold) {
        console.log(`No threshold config found for ${subject}, skipping`);
        continue;
      }

      const adjustmentsMade = [];

      // Adjust sampling rate based on calibration gap
      let newSamplingRate = currentThreshold.sampling_rate;
      if (avgGap > 15 && totalSamples < 50) {
        // Large gap and insufficient data - increase sampling
        newSamplingRate = Math.min(0.3, currentThreshold.sampling_rate * 1.5);
        adjustmentsMade.push({
          type: 'sampling_rate',
          old: currentThreshold.sampling_rate,
          new: newSamplingRate,
          reason: `High calibration gap (${avgGap.toFixed(1)}%) with insufficient samples (${totalSamples})`,
        });
      } else if (avgGap < 5 && totalSamples > 100) {
        // Well calibrated with lots of data - can decrease sampling
        newSamplingRate = Math.max(0.05, currentThreshold.sampling_rate * 0.8);
        adjustmentsMade.push({
          type: 'sampling_rate',
          old: currentThreshold.sampling_rate,
          new: newSamplingRate,
          reason: `Excellent calibration (${avgGap.toFixed(1)}%) with sufficient samples (${totalSamples})`,
        });
      }

      // AI Self-Learning: Adjust auto-accept threshold based on actual student outcomes
      const highConfidenceCals = cals.filter((c: any) => {
        const rangeStr = String(c.reported_confidence_range);
        const match = rangeStr.match(/\[([\d.]+),\s*([\d.]+)\)/);
        if (!match) return false;
        return parseFloat(match[1]) >= 0.85; // Consider 85%+ as high confidence
      });

      if (highConfidenceCals.length > 0) {
        const highConfAvgAccuracy = highConfidenceCals.reduce((sum: number, c: any) => sum + c.actual_accuracy, 0) / highConfidenceCals.length;
        const highConfSamples = highConfidenceCals.reduce((sum: number, c: any) => sum + c.sample_size, 0);
        let newAutoAcceptThreshold = currentThreshold.auto_accept_threshold;

        // AI learns: if highly confident predictions are consistently accurate, become more confident
        if (highConfAvgAccuracy >= 92 && highConfSamples > 50) {
          newAutoAcceptThreshold = Math.max(0.85, currentThreshold.auto_accept_threshold - 0.03);
          adjustmentsMade.push({
            type: 'auto_accept_threshold',
            old: currentThreshold.auto_accept_threshold,
            new: newAutoAcceptThreshold,
            reason: `AI self-learning: High confidence predictions accurate at ${highConfAvgAccuracy.toFixed(1)}% (n=${highConfSamples})`,
          });
        } else if (highConfAvgAccuracy < 85) {
          // AI learns: if confident predictions are often wrong, become more cautious
          newAutoAcceptThreshold = Math.min(0.95, currentThreshold.auto_accept_threshold + 0.03);
          adjustmentsMade.push({
            type: 'auto_accept_threshold',
            old: currentThreshold.auto_accept_threshold,
            new: newAutoAcceptThreshold,
            reason: `AI self-learning: High confidence accuracy only ${highConfAvgAccuracy.toFixed(1)}%, increasing caution`,
          });
        }

        // Update threshold if changes were made
        if (newAutoAcceptThreshold !== currentThreshold.auto_accept_threshold) {
          await supabaseClient
            .from('confidence_thresholds')
            .update({ 
              auto_accept_threshold: newAutoAcceptThreshold,
              last_adjusted: new Date().toISOString()
            })
            .eq('subject', subject);

          // Log AI self-improvement adjustment
          await supabaseClient
            .from('threshold_adjustments')
            .insert({
              subject,
              adjustment_type: 'auto_accept_threshold',
              previous_value: currentThreshold.auto_accept_threshold,
              new_value: newAutoAcceptThreshold,
              calibration_gap: avgGap,
              reason: adjustmentsMade[adjustmentsMade.length - 1].reason,
              automated: true,
              adjusted_by: user.id,
            });
        }
      }

      // Update sampling rate if changed
      if (newSamplingRate !== currentThreshold.sampling_rate) {
        await supabaseClient
          .from('confidence_thresholds')
          .update({ 
            sampling_rate: newSamplingRate,
            calibration_quality: 100 - avgGap
          })
          .eq('subject', subject);

        // Log adjustment
        await supabaseClient
          .from('threshold_adjustments')
          .insert({
            subject,
            adjustment_type: 'sampling_rate',
            previous_value: currentThreshold.sampling_rate,
            new_value: newSamplingRate,
            calibration_gap: avgGap,
            reason: adjustmentsMade.find(a => a.type === 'sampling_rate')?.reason || 'Automatic adjustment',
            automated: true,
            adjusted_by: user.id,
          });
      }

      if (adjustmentsMade.length > 0) {
        adjustments.push({
          subject,
          calibration_gap: avgGap,
          total_samples: totalSamples,
          adjustments: adjustmentsMade,
        });
        console.log(`Adjusted thresholds for ${subject}:`, adjustmentsMade);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Adjusted thresholds for ${adjustments.length} subjects`,
        adjustments,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in adjust-confidence-thresholds:', error);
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
