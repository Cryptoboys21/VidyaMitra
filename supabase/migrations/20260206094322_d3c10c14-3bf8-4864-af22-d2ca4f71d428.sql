-- Fix: Unlock first topic (topic_index = 0) of each chapter for all existing students
-- This ensures students can start learning from any chapter
UPDATE chapter_topic_progress
SET mastery_status = 'unlocked', updated_at = now()
WHERE topic_index = 0 AND mastery_status = 'locked';