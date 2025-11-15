-- Phase 4: Automated Confidence Adjustment Tables (Fixed)

-- Table to store dynamic confidence thresholds per subject
CREATE TABLE IF NOT EXISTS confidence_thresholds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  confidence_min NUMERIC NOT NULL DEFAULT 0.7,
  confidence_max NUMERIC NOT NULL DEFAULT 1.0,
  sampling_rate NUMERIC NOT NULL DEFAULT 0.1,
  auto_accept_threshold NUMERIC NOT NULL DEFAULT 0.95,
  calibration_quality NUMERIC,
  last_adjusted TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(subject)
);

-- Table to track threshold adjustment history
CREATE TABLE IF NOT EXISTS threshold_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  adjustment_type TEXT NOT NULL,
  previous_value NUMERIC NOT NULL,
  new_value NUMERIC NOT NULL,
  calibration_gap NUMERIC,
  reason TEXT NOT NULL,
  automated BOOLEAN DEFAULT true,
  adjusted_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table for calibration windows (sliding window analysis)
CREATE TABLE IF NOT EXISTS calibration_windows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  window_type TEXT NOT NULL,
  window_start TIMESTAMP WITH TIME ZONE NOT NULL,
  window_end TIMESTAMP WITH TIME ZONE NOT NULL,
  reported_confidence_range NUMRANGE NOT NULL,
  actual_accuracy NUMERIC NOT NULL,
  sample_size INTEGER DEFAULT 0,
  calibration_gap NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_threshold_adjustments_subject ON threshold_adjustments(subject);
CREATE INDEX IF NOT EXISTS idx_threshold_adjustments_created_at ON threshold_adjustments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_calibration_windows_subject ON calibration_windows(subject);
CREATE INDEX IF NOT EXISTS idx_calibration_windows_type ON calibration_windows(window_type);
CREATE INDEX IF NOT EXISTS idx_calibration_windows_dates ON calibration_windows(window_start, window_end);

-- RLS Policies
ALTER TABLE confidence_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE threshold_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE calibration_windows ENABLE ROW LEVEL SECURITY;

-- Admin access to all threshold data
CREATE POLICY "Admin full access to confidence_thresholds"
  ON confidence_thresholds
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admin full access to threshold_adjustments"
  ON threshold_adjustments
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admin full access to calibration_windows"
  ON calibration_windows
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Expert read access via expert_profiles table
CREATE POLICY "Expert read access to confidence_thresholds"
  ON confidence_thresholds
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM expert_profiles
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Expert read access to threshold_adjustments"
  ON threshold_adjustments
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM expert_profiles
      WHERE user_id = auth.uid()
    )
  );

-- Insert default thresholds for common subjects
INSERT INTO confidence_thresholds (subject, confidence_min, confidence_max, sampling_rate, auto_accept_threshold)
VALUES 
  ('UPSC Polity', 0.7, 1.0, 0.15, 0.92),
  ('UPSC History', 0.7, 1.0, 0.15, 0.92),
  ('UPSC Geography', 0.7, 1.0, 0.15, 0.92),
  ('UPSC Economy', 0.7, 1.0, 0.15, 0.92),
  ('Math', 0.7, 1.0, 0.12, 0.95),
  ('Physics', 0.7, 1.0, 0.12, 0.95),
  ('Chemistry', 0.7, 1.0, 0.12, 0.95)
ON CONFLICT (subject) DO NOTHING;

-- Trigger to update last_adjusted timestamp
CREATE OR REPLACE FUNCTION update_threshold_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_adjusted = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER update_confidence_thresholds_timestamp
  BEFORE UPDATE ON confidence_thresholds
  FOR EACH ROW
  EXECUTE FUNCTION update_threshold_timestamp();