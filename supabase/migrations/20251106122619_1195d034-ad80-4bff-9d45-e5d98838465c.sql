-- Drop triggers first
DROP TRIGGER IF EXISTS update_ai_confidence_calibration_timestamp ON public.ai_confidence_calibration;
DROP TRIGGER IF EXISTS update_prediction_weights_timestamp ON public.prediction_model_weights;

-- Now drop and recreate the function with proper search_path
DROP FUNCTION IF EXISTS update_calibration_timestamp();

CREATE OR REPLACE FUNCTION update_calibration_timestamp()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.last_updated = NOW();
  RETURN NEW;
END;
$$;

-- Recreate the triggers
CREATE TRIGGER update_ai_confidence_calibration_timestamp
  BEFORE UPDATE ON public.ai_confidence_calibration
  FOR EACH ROW
  EXECUTE FUNCTION update_calibration_timestamp();

CREATE TRIGGER update_prediction_weights_timestamp
  BEFORE UPDATE ON public.prediction_model_weights
  FOR EACH ROW
  EXECUTE FUNCTION update_calibration_timestamp();