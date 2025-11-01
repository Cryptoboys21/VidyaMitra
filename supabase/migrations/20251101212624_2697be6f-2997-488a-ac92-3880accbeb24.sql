-- Add conversation continuation fields to teaching_sessions
ALTER TABLE public.teaching_sessions
ADD COLUMN IF NOT EXISTS parent_conversation_id UUID REFERENCES public.teaching_sessions(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS conversation_part INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS archived_messages JSONB DEFAULT '[]'::jsonb;

-- Add index for finding conversation chains
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_parent_conversation 
ON public.teaching_sessions(parent_conversation_id) 
WHERE parent_conversation_id IS NOT NULL;

-- Add index for finding active conversations by student
CREATE INDEX IF NOT EXISTS idx_teaching_sessions_active_student 
ON public.teaching_sessions(student_id, is_active) 
WHERE is_active = true;

-- Add comment for documentation
COMMENT ON COLUMN public.teaching_sessions.parent_conversation_id IS 'Links to the previous conversation when this is a continuation (for handling 200 message limit)';
COMMENT ON COLUMN public.teaching_sessions.conversation_part IS 'Part number in a multi-part conversation (1, 2, 3, etc.)';
COMMENT ON COLUMN public.teaching_sessions.archived_messages IS 'Stores older messages when conversation is continued to new session';