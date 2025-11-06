-- Create AI Confidence Calibration table
CREATE TABLE IF NOT EXISTS public.ai_confidence_calibration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  reported_confidence_range NUMRANGE NOT NULL,
  actual_accuracy NUMERIC NOT NULL CHECK (actual_accuracy >= 0 AND actual_accuracy <= 100),
  sample_size INTEGER NOT NULL DEFAULT 0 CHECK (sample_size >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject, reported_confidence_range)
);

-- Create index for faster lookups
CREATE INDEX idx_ai_confidence_subject ON public.ai_confidence_calibration(subject);

-- Enable RLS
ALTER TABLE public.ai_confidence_calibration ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read calibration data (needed for AI to apply calibration)
CREATE POLICY "Allow read access to calibration data"
  ON public.ai_confidence_calibration
  FOR SELECT
  TO authenticated
  USING (true);

-- Create Prediction Model Weights table
CREATE TABLE IF NOT EXISTS public.prediction_model_weights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  education_level TEXT NOT NULL,
  mastery_weight NUMERIC NOT NULL CHECK (mastery_weight >= 0 AND mastery_weight <= 1),
  test_weight NUMERIC NOT NULL CHECK (test_weight >= 0 AND test_weight <= 1),
  engagement_weight NUMERIC NOT NULL CHECK (engagement_weight >= 0 AND engagement_weight <= 1),
  mae NUMERIC CHECK (mae >= 0),
  rmse NUMERIC CHECK (rmse >= 0),
  r_squared NUMERIC,
  sample_size INTEGER NOT NULL DEFAULT 0 CHECK (sample_size >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_trained TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject, education_level)
);

-- Create index for faster lookups
CREATE INDEX idx_prediction_weights_lookup ON public.prediction_model_weights(subject, education_level);

-- Enable RLS
ALTER TABLE public.prediction_model_weights ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read model weights (needed for predictions)
CREATE POLICY "Allow read access to model weights"
  ON public.prediction_model_weights
  FOR SELECT
  TO authenticated
  USING (true);

-- Add trigger to update last_updated timestamp
CREATE OR REPLACE FUNCTION update_calibration_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ai_confidence_calibration_timestamp
  BEFORE UPDATE ON public.ai_confidence_calibration
  FOR EACH ROW
  EXECUTE FUNCTION update_calibration_timestamp();

CREATE TRIGGER update_prediction_weights_timestamp
  BEFORE UPDATE ON public.prediction_model_weights
  FOR EACH ROW
  EXECUTE FUNCTION update_calibration_timestamp();