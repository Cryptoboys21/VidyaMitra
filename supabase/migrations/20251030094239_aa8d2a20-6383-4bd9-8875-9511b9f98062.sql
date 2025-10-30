-- Add voice mode columns to teaching_sessions
ALTER TABLE teaching_sessions 
ADD COLUMN IF NOT EXISTS voice_mode_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS audio_input_duration_seconds INTEGER,
ADD COLUMN IF NOT EXISTS detected_language TEXT;

-- Create voice usage logs table
CREATE TABLE IF NOT EXISTS voice_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  session_id UUID REFERENCES teaching_sessions(id),
  audio_duration_seconds INTEGER,
  model_used TEXT DEFAULT 'google/gemini-2.5-flash',
  detected_language TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on voice_usage_logs
ALTER TABLE voice_usage_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for voice_usage_logs
CREATE POLICY "Users can view their own voice usage"
ON voice_usage_logs FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "System can insert voice usage logs"
ON voice_usage_logs FOR INSERT
WITH CHECK (true);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_voice_usage_logs_user_id ON voice_usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_voice_usage_logs_session_id ON voice_usage_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_voice_usage_logs_created_at ON voice_usage_logs(created_at DESC);