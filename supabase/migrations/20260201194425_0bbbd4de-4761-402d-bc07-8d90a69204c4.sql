-- Create table to cache generated diagrams
CREATE TABLE IF NOT EXISTS generated_diagrams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_hash TEXT NOT NULL UNIQUE,
  topic TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT,
  image_url TEXT NOT NULL,
  caption TEXT,
  labels JSONB DEFAULT '[]',
  generation_time_ms INTEGER,
  usage_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '30 days')
);

-- Index for fast lookups
CREATE INDEX idx_generated_diagrams_hash ON generated_diagrams(topic_hash);
CREATE INDEX idx_generated_diagrams_topic ON generated_diagrams(topic);
CREATE INDEX idx_generated_diagrams_subject ON generated_diagrams(subject);

-- RLS policies
ALTER TABLE generated_diagrams ENABLE ROW LEVEL SECURITY;

-- Anyone can read cached diagrams (they're educational content)
CREATE POLICY "Anyone can read diagrams" ON generated_diagrams
  FOR SELECT USING (true);

-- Only service role can manage diagrams (insert/update/delete)
-- Service role bypasses RLS, so no explicit policy needed for it