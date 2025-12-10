-- =====================================================
-- PHASE 1: LearningDNA 127-Pattern Adaptive Teaching Engine
-- Complete Database Schema
-- =====================================================

-- 1. Main student_learning_dna table with all 127 patterns
CREATE TABLE public.student_learning_dna (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE,
  
  -- COGNITIVE PATTERNS (1-12) - Learning style preferences
  cognitive_patterns JSONB NOT NULL DEFAULT '{
    "visual_diagram": 0.5,
    "visual_spatial": 0.5,
    "verbal_step": 0.5,
    "verbal_analogy": 0.5,
    "auditory_narration": 0.5,
    "example_first": 0.5,
    "theory_first": 0.5,
    "abstract_concrete": 0.5,
    "concrete_abstract": 0.5,
    "fast_pacing": 0.5,
    "slow_deliberate": 0.5,
    "multimodal": 0.5
  }'::jsonb,
  
  -- ERROR/MASTERY PATTERNS (13-37) - Error types and mastery indicators
  error_mastery_patterns JSONB NOT NULL DEFAULT '{
    "conceptual_misunderstanding": 0.5,
    "careless_calc": 0.5,
    "misread_question": 0.5,
    "time_management": 0.5,
    "overconfidence": 0.5,
    "underconfidence": 0.5,
    "pattern_recognition_weak": 0.5,
    "procedural_memory_weak": 0.5,
    "first_try_success": 0.5,
    "needs_2_attempts": 0.5,
    "needs_3plus_attempts": 0.5,
    "rapid_forgetting": 0.5,
    "spaced_rep_resistance": 0.5,
    "transfer_learning_weak": 0.5,
    "prereq_gap": 0.5,
    "sequencing_error": 0.5,
    "multi_step_breakdown": 0.5,
    "estimation_weak": 0.5,
    "unit_conversion": 0.5,
    "notation_confusion": 0.5,
    "vocab_gap": 0.5,
    "attention_breaks": 0.5,
    "working_memory_overload": 0.5,
    "interference_prior": 0.5,
    "motivation_drop": 0.5
  }'::jsonb,
  
  -- BEHAVIORAL PATTERNS (38-55) - Study habits and timing
  behavioral_patterns JSONB NOT NULL DEFAULT '{
    "morning_peak": 0.5,
    "afternoon_peak": 0.5,
    "evening_peak": 0.5,
    "late_night_peak": 0.5,
    "weekend_study": 0.5,
    "weekday_study": 0.5,
    "short_session": 0.5,
    "medium_session": 0.5,
    "long_session": 0.5,
    "streak_consistency": 0.5,
    "binge_study": 0.5,
    "procrastination": 0.5,
    "momentum_builder": 0.5,
    "fatigue_accum": 0.5,
    "distraction_sensitive": 0.5,
    "task_switch_freq": 0.5,
    "completion_obsession": 0.5,
    "perfectionism_block": 0.5
  }'::jsonb,
  
  -- AFFECTIVE PATTERNS (56-70) - Emotional and motivational states
  affective_patterns JSONB NOT NULL DEFAULT '{
    "frustration_low": 0.5,
    "frustration_high": 0.5,
    "confidence_success": 0.5,
    "confidence_failure": 0.5,
    "anxiety_time_pressure": 0.5,
    "boredom_easy": 0.5,
    "engagement_challenge": 0.5,
    "demotivation_plateau": 0.5,
    "celebration_wins": 0.5,
    "resilience_setbacks": 0.5,
    "self_doubt": 0.5,
    "external_locus": 0.5,
    "internal_locus": 0.5,
    "growth_mindset": 0.5,
    "fixed_mindset": 0.5
  }'::jsonb,
  
  -- META-COGNITIVE PATTERNS (71-82) - Self-awareness and learning strategies
  meta_cognitive_patterns JSONB NOT NULL DEFAULT '{
    "self_monitoring": 0.5,
    "planning_accuracy": 0.5,
    "goal_specificity": 0.5,
    "reflection_session": 0.5,
    "strategy_adapt": 0.5,
    "help_seeking_timely": 0.5,
    "practice_spacing": 0.5,
    "deliberate_practice": 0.5,
    "interleaving_pref": 0.5,
    "retrieval_pref": 0.5,
    "elaboration_pref": 0.5,
    "dual_coding": 0.5
  }'::jsonb,
  
  -- PERFORMANCE PATTERNS (83-127) - Subject mastery and metrics
  performance_patterns JSONB NOT NULL DEFAULT '{
    "math_algebra": 0.5,
    "math_geometry": 0.5,
    "math_calculus": 0.5,
    "math_statistics": 0.5,
    "math_trigonometry": 0.5,
    "physics_mechanics": 0.5,
    "physics_electromagnetism": 0.5,
    "physics_thermodynamics": 0.5,
    "physics_optics": 0.5,
    "physics_modern": 0.5,
    "chemistry_organic": 0.5,
    "chemistry_inorganic": 0.5,
    "chemistry_physical": 0.5,
    "biology_cell": 0.5,
    "biology_genetics": 0.5,
    "biology_ecology": 0.5,
    "biology_human": 0.5,
    "history_ancient": 0.5,
    "history_medieval": 0.5,
    "history_modern": 0.5,
    "geography_physical": 0.5,
    "geography_human": 0.5,
    "geography_economic": 0.5,
    "polity_constitution": 0.5,
    "polity_governance": 0.5,
    "economics_micro": 0.5,
    "economics_macro": 0.5,
    "economics_indian": 0.5,
    "english_grammar": 0.5,
    "english_comprehension": 0.5,
    "english_writing": 0.5,
    "general_knowledge": 0.5,
    "current_affairs": 0.5,
    "reasoning_logical": 0.5,
    "reasoning_analytical": 0.5,
    "avg_time_per_question": 0.5,
    "first_try_global": 0.5,
    "session_completion_rate": 0.5,
    "topic_switch_freq": 0.5,
    "hint_usage_rate": 0.5,
    "revision_frequency": 0.5,
    "practice_consistency": 0.5,
    "improvement_velocity": 0.5,
    "mastery_retention": 0.5,
    "cross_topic_transfer": 0.5
  }'::jsonb,
  
  -- TOP 5 patterns cache (pre-computed for fast access)
  top_5_patterns JSONB NOT NULL DEFAULT '[]'::jsonb,
  
  -- Aggregated metrics
  total_interactions INTEGER NOT NULL DEFAULT 0,
  total_questions_answered INTEGER NOT NULL DEFAULT 0,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  total_study_minutes INTEGER NOT NULL DEFAULT 0,
  
  -- Timestamps
  last_dna_update TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. DNA Update Events table for audit trail and pattern change tracking
CREATE TABLE public.dna_update_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL,
  
  -- Event details
  event_type TEXT NOT NULL, -- 'question_answered', 'session_start', 'session_end', etc.
  event_source TEXT, -- 'tutor-math', 'mastery-test', etc.
  
  -- Pattern changes
  patterns_changed JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence_before JSONB DEFAULT '{}'::jsonb,
  confidence_after JSONB NOT NULL DEFAULT '{}'::jsonb,
  
  -- Context
  subject TEXT,
  topic TEXT,
  teaching_strategy_used TEXT,
  motivation_nudge TEXT,
  
  -- Event metadata
  event_data JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. DNA Teaching Adaptations table (pattern-to-strategy mappings)
CREATE TABLE public.dna_teaching_adaptations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  pattern_id INTEGER NOT NULL UNIQUE,
  pattern_name TEXT NOT NULL UNIQUE,
  pattern_category TEXT NOT NULL, -- 'cognitive', 'error_mastery', 'behavioral', 'affective', 'meta_cognitive', 'performance'
  
  -- Adaptation rules
  min_confidence NUMERIC NOT NULL DEFAULT 0.7,
  max_confidence NUMERIC NOT NULL DEFAULT 1.0,
  
  -- Teaching strategy
  teaching_strategy TEXT NOT NULL,
  prompt_modification TEXT NOT NULL,
  example_phrase TEXT, -- "Since you prefer examples first..."
  
  -- Priority (higher = more important when multiple patterns apply)
  priority INTEGER NOT NULL DEFAULT 5,
  
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================
-- INDEXES for performance
-- =====================================================

CREATE INDEX idx_student_learning_dna_student_id ON public.student_learning_dna(student_id);
CREATE INDEX idx_student_learning_dna_last_update ON public.student_learning_dna(last_dna_update DESC);
CREATE INDEX idx_student_learning_dna_top_5 ON public.student_learning_dna USING GIN(top_5_patterns);

CREATE INDEX idx_dna_update_events_student_id ON public.dna_update_events(student_id);
CREATE INDEX idx_dna_update_events_created_at ON public.dna_update_events(created_at DESC);
CREATE INDEX idx_dna_update_events_event_type ON public.dna_update_events(event_type);
CREATE INDEX idx_dna_update_events_subject ON public.dna_update_events(subject);

CREATE INDEX idx_dna_teaching_adaptations_pattern_id ON public.dna_teaching_adaptations(pattern_id);
CREATE INDEX idx_dna_teaching_adaptations_category ON public.dna_teaching_adaptations(pattern_category);
CREATE INDEX idx_dna_teaching_adaptations_active ON public.dna_teaching_adaptations(is_active) WHERE is_active = true;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE public.student_learning_dna ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dna_update_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dna_teaching_adaptations ENABLE ROW LEVEL SECURITY;

-- student_learning_dna policies
CREATE POLICY "Students can view their own DNA"
  ON public.student_learning_dna FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students can insert their own DNA"
  ON public.student_learning_dna FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Students can update their own DNA"
  ON public.student_learning_dna FOR UPDATE
  USING (student_id = auth.uid());

CREATE POLICY "Parents can view their students DNA"
  ON public.student_learning_dna FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM parent_students
    WHERE parent_students.parent_id = auth.uid()
    AND parent_students.student_id = student_learning_dna.student_id
  ));

CREATE POLICY "Service role can manage all DNA"
  ON public.student_learning_dna FOR ALL
  USING (true)
  WITH CHECK (true);

-- dna_update_events policies
CREATE POLICY "Students can view their own DNA events"
  ON public.dna_update_events FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Students can insert their own DNA events"
  ON public.dna_update_events FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Service role can manage all DNA events"
  ON public.dna_update_events FOR ALL
  USING (true)
  WITH CHECK (true);

-- dna_teaching_adaptations policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view adaptations"
  ON public.dna_teaching_adaptations FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage adaptations"
  ON public.dna_teaching_adaptations FOR ALL
  USING (EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  ));

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Update timestamp trigger for student_learning_dna
CREATE TRIGGER update_student_learning_dna_updated_at
  BEFORE UPDATE ON public.student_learning_dna
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Update timestamp trigger for dna_teaching_adaptations
CREATE TRIGGER update_dna_teaching_adaptations_updated_at
  BEFORE UPDATE ON public.dna_teaching_adaptations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- INSERT ALL 127 PATTERN-TO-STRATEGY MAPPINGS
-- =====================================================

INSERT INTO public.dna_teaching_adaptations (pattern_id, pattern_name, pattern_category, teaching_strategy, prompt_modification, example_phrase, priority) VALUES
-- COGNITIVE PATTERNS (1-12)
(1, 'visual_diagram', 'cognitive', 'Use diagrams, charts, and visual layouts first', 'Always start explanations with a diagram or visual representation. Draw flowcharts for processes, use tables for comparisons.', 'Since you learn best with visuals, let me draw this for you...', 9),
(2, 'visual_spatial', 'cognitive', 'Use spatial relationships and positioning', 'Explain concepts using spatial metaphors. Position information in structured layouts. Use mind maps.', 'Let me arrange this spatially so you can see the relationships...', 8),
(3, 'verbal_step', 'cognitive', 'Provide step-by-step verbal instructions', 'Break down into numbered steps. Use clear sequential language. Avoid visual-only explanations.', 'Let me walk you through this step by step...', 8),
(4, 'verbal_analogy', 'cognitive', 'Use analogies and metaphors extensively', 'Connect new concepts to familiar experiences. Use "think of it like..." frequently.', 'Think of it like this analogy you might know...', 8),
(5, 'auditory_narration', 'cognitive', 'Use narrative storytelling style', 'Explain as if telling a story. Use conversational tone. Include "imagine..." scenarios.', 'Let me tell you the story of how this works...', 7),
(6, 'example_first', 'cognitive', 'Always show 3 examples before theory', 'Start with concrete examples, then derive the rule. Show worked problems before explaining concepts.', 'Since you prefer examples first, here are 3 problems I have solved...', 10),
(7, 'theory_first', 'cognitive', 'Explain theory before examples', 'Define concepts first, establish rules, then show 2 examples. Build from abstract to concrete.', 'Let me first explain the underlying principle...', 10),
(8, 'abstract_concrete', 'cognitive', 'Start abstract, then ground in concrete', 'Begin with general principles, then provide specific applications and examples.', 'Starting with the abstract concept, then I will show you how it applies...', 7),
(9, 'concrete_abstract', 'cognitive', 'Start concrete, then abstract', 'Begin with specific examples, then derive general principles and patterns.', 'Let me start with something concrete you can relate to...', 7),
(10, 'fast_pacing', 'cognitive', 'Use fast pacing, concise explanations', 'Keep explanations brief. Skip obvious steps. Move quickly between concepts. Avoid repetition.', 'I will keep this concise since you prefer fast pacing...', 9),
(11, 'slow_deliberate', 'cognitive', 'Use slow, detailed micro-steps', 'Break everything into tiny steps. Pause between concepts. Check understanding frequently.', 'Let me go through this slowly, step by step...', 9),
(12, 'multimodal', 'cognitive', 'Combine visual, verbal, and kinesthetic', 'Use mixed media: text + diagrams + examples + interactive elements.', 'I will explain this using multiple approaches...', 6),

-- ERROR/MASTERY PATTERNS (13-37)
(13, 'conceptual_misunderstanding', 'error_mastery', 'Rebuild foundations first', 'Identify and address root misconceptions. Do not proceed until foundations are solid.', 'I notice you may have a gap in the foundation - let me rebuild that first...', 10),
(14, 'careless_calc', 'error_mastery', 'Emphasize double-checking calculations', 'Add "verify your arithmetic" reminders. Show calculation steps explicitly.', 'Remember to double-check your calculations - let me show each step...', 8),
(15, 'misread_question', 'error_mastery', 'Highlight key terms in questions', 'Underline/bold critical words. Restate what the question is asking before solving.', 'Let me highlight the key terms in this question...', 8),
(16, 'time_management', 'error_mastery', 'Include time estimates per step', 'Add time budgets. Suggest when to move on vs. when to persist.', 'This step should take about 2 minutes - do not spend more than 3...', 7),
(17, 'overconfidence', 'error_mastery', 'Add verification checkpoints', 'Include self-check questions. Require proof of understanding before proceeding.', 'Before we move on, let me verify you have got this...', 8),
(18, 'underconfidence', 'error_mastery', 'Add encouragement and validation', 'Celebrate small wins. Point out correct reasoning. Build confidence gradually.', 'You are doing great! That thinking is exactly right...', 8),
(19, 'pattern_recognition_weak', 'error_mastery', 'Make patterns explicit', 'Highlight recurring patterns. Create pattern templates. Compare similar problems.', 'Notice the pattern here - this is the same structure as...', 7),
(20, 'procedural_memory_weak', 'error_mastery', 'Provide procedure checklists', 'Create step-by-step checklists. Use mnemonics for procedures.', 'Here is a checklist you can follow every time...', 7),
(21, 'first_try_success', 'error_mastery', 'Challenge with harder problems', 'Skip basic explanations. Provide advanced challenges. Expect quick mastery.', 'Since you usually get it on the first try, here is a challenging variation...', 6),
(22, 'needs_2_attempts', 'error_mastery', 'Expect iteration, provide feedback loops', 'Design for 2 attempts. Give targeted feedback after first try.', 'Take your time - most people need a couple of attempts here...', 6),
(23, 'needs_3plus_attempts', 'error_mastery', 'Provide extensive scaffolding', 'Break into smaller chunks. Provide multiple hints. Expect gradual progress.', 'Let us break this down into smaller pieces...', 7),
(24, 'rapid_forgetting', 'error_mastery', 'Add immediate review cycles', 'Include quick reviews. Repeat key points. Schedule follow-ups.', 'Let me quickly review what we just covered...', 8),
(25, 'spaced_rep_resistance', 'error_mastery', 'Make review engaging', 'Gamify review sessions. Vary review formats. Show progress.', 'Here is a fun way to review this...', 6),
(26, 'transfer_learning_weak', 'error_mastery', 'Explicitly connect to other contexts', 'Show how concepts apply elsewhere. Practice transfer with varied examples.', 'This same concept applies in these other areas...', 7),
(27, 'prereq_gap', 'error_mastery', 'Fill prerequisite gaps first', 'Identify missing prerequisites. Teach those before main topic.', 'First, let me make sure you have the prerequisites...', 9),
(28, 'sequencing_error', 'error_mastery', 'Use numbered steps explicitly', 'Always number steps. Emphasize order. Use "first... then... finally..."', 'The order matters here - step 1, then step 2...', 7),
(29, 'multi_step_breakdown', 'error_mastery', 'Break complex problems into parts', 'Decompose problems. Solve each part separately. Combine at end.', 'Let us tackle this one piece at a time...', 8),
(30, 'estimation_weak', 'error_mastery', 'Practice estimation before calculation', 'Estimate answers first. Compare estimates to actuals.', 'Before calculating, let us estimate what the answer should be...', 6),
(31, 'unit_conversion', 'error_mastery', 'Emphasize units throughout', 'Always include units. Show unit conversion steps. Verify unit consistency.', 'Pay special attention to the units here...', 7),
(32, 'notation_confusion', 'error_mastery', 'Clarify notation explicitly', 'Define all symbols. Use consistent notation. Avoid ambiguous symbols.', 'Let me clarify what each symbol means...', 7),
(33, 'vocab_gap', 'error_mastery', 'Define terms before using', 'Provide glossaries. Define jargon. Use simple language when possible.', 'First, let me define this term...', 7),
(34, 'attention_breaks', 'error_mastery', 'Use shorter segments with breaks', 'Keep explanations under 5 minutes. Include interactive breaks.', 'Let us take a quick mental break here...', 7),
(35, 'working_memory_overload', 'error_mastery', 'Reduce cognitive load', 'Show only essential info. Use external memory aids. Chunk information.', 'Let me simplify this so it is easier to hold in your mind...', 8),
(36, 'interference_prior', 'error_mastery', 'Address prior misconceptions', 'Explicitly contrast with prior incorrect learning. Highlight differences.', 'This might seem similar to something else, but note the key difference...', 7),
(37, 'motivation_drop', 'error_mastery', 'Add motivational elements', 'Connect to goals. Show progress. Celebrate achievements.', 'Remember why this matters for your goals...', 7),

-- BEHAVIORAL PATTERNS (38-55)
(38, 'morning_peak', 'behavioral', 'Acknowledge optimal morning timing', 'Reference morning productivity. Schedule challenging work for morning.', 'Perfect time to study! Your brain is at peak performance in the morning...', 6),
(39, 'afternoon_peak', 'behavioral', 'Acknowledge afternoon timing', 'Reference afternoon sweet spot. Note post-lunch energy.', 'Great afternoon study session! This is your productive time...', 6),
(40, 'evening_peak', 'behavioral', 'Acknowledge evening timing', 'Reference evening focus. Note wind-down benefits.', 'Evening learning works great for you! Let us make the most of it...', 6),
(41, 'late_night_peak', 'behavioral', 'Acknowledge late night timing', 'Reference night owl productivity. Keep sessions focused.', 'Night owl mode activated! Your focus is strong at this hour...', 6),
(42, 'weekend_study', 'behavioral', 'Reference weekend study patterns', 'Acknowledge weekend dedication. Suggest balanced sessions.', 'Great weekend study habit! Let us make it count...', 5),
(43, 'weekday_study', 'behavioral', 'Reference weekday study patterns', 'Acknowledge consistent weekday practice. Build on routine.', 'Consistent weekday studying is key - you are doing great...', 5),
(44, 'short_session', 'behavioral', 'Optimize for 15-20 min sessions', 'Keep lessons compact. Quick wins. Clear endings.', 'Quick focused session today - let us nail one concept...', 7),
(45, 'medium_session', 'behavioral', 'Optimize for 30-45 min sessions', 'Balanced depth. Include practice. Natural pacing.', 'Perfect session length for solid learning...', 6),
(46, 'long_session', 'behavioral', 'Optimize for 60+ min sessions', 'Deep dives. Multiple topics. Include breaks.', 'Great for a deep dive session! We can cover a lot...', 6),
(47, 'streak_consistency', 'behavioral', 'Celebrate and maintain streaks', 'Reference streak progress. Encourage continuation.', 'Your streak is impressive! Let us keep it going...', 7),
(48, 'binge_study', 'behavioral', 'Structure intensive sessions', 'Provide marathon-friendly content. Include recovery periods.', 'I see you are in intensive mode - let me structure this for a longer session...', 6),
(49, 'procrastination', 'behavioral', 'Use micro-tasks to start', 'Suggest "just 5 minutes" starts. Break barriers to entry.', 'Just 5 minutes on this - you can do that...', 8),
(50, 'momentum_builder', 'behavioral', 'Build on initial success', 'Start easy. Build difficulty. Maintain flow state.', 'You are building great momentum - let us keep it going...', 7),
(51, 'fatigue_accum', 'behavioral', 'Monitor and prevent fatigue', 'Suggest breaks. Reduce complexity when tired. End sessions before exhaustion.', 'You have been working hard - maybe take a short break...', 7),
(52, 'distraction_sensitive', 'behavioral', 'Keep focus tight', 'Minimize tangents. Clear single focus. Reduce clutter.', 'Let us stay laser-focused on this one thing...', 7),
(53, 'task_switch_freq', 'behavioral', 'Manage context switching', 'Clear transitions. Summarize before switching. Reduce switches.', 'Before we switch topics, let me summarize...', 6),
(54, 'completion_obsession', 'behavioral', 'Provide clear completion markers', 'Show progress to completion. Celebrate finishing. Clear endpoints.', 'You are almost at 100% completion on this!', 6),
(55, 'perfectionism_block', 'behavioral', 'Encourage good enough', 'Accept progress over perfection. Set time limits. Move on.', 'Good enough is perfect - let us not overthink this...', 7),

-- AFFECTIVE PATTERNS (56-70)
(56, 'frustration_low', 'affective', 'Maintain positive momentum', 'Keep things moving. Celebrate ease. Build on success.', 'You are handling this beautifully!', 5),
(57, 'frustration_high', 'affective', 'Reduce difficulty and encourage', 'Simplify immediately. Provide wins. Offer reassurance.', 'Let me make this easier - you are doing better than you think...', 9),
(58, 'confidence_success', 'affective', 'Reinforce successful strategies', 'Reference past wins. Build on proven approaches.', 'You have shown you can do this before - same approach...', 6),
(59, 'confidence_failure', 'affective', 'Rebuild from setbacks', 'Normalize struggle. Show recovery path. Small wins first.', 'Everyone struggles here - let us rebuild step by step...', 8),
(60, 'anxiety_time_pressure', 'affective', 'Reduce time pressure cues', 'Remove timers. Emphasize mastery over speed. Calm pacing.', 'No rush here - take your time to really understand...', 8),
(61, 'boredom_easy', 'affective', 'Increase challenge', 'Skip basics. Add complexity. Introduce advanced concepts.', 'Let us skip the easy stuff and tackle something challenging...', 7),
(62, 'engagement_challenge', 'affective', 'Maintain optimal challenge', 'Balance difficulty. Keep in flow zone. Vary challenge level.', 'This is right in your sweet spot of challenge...', 7),
(63, 'demotivation_plateau', 'affective', 'Show hidden progress', 'Highlight improvements. Change perspective. Introduce novelty.', 'You have actually improved a lot - let me show you...', 8),
(64, 'celebration_wins', 'affective', 'Celebrate achievements', 'Acknowledge progress. Reward milestones. Express enthusiasm.', 'Excellent! That deserves a celebration!', 6),
(65, 'resilience_setbacks', 'affective', 'Support through difficulties', 'Normalize challenges. Provide recovery strategies. Encourage persistence.', 'Setbacks are part of learning - you have got this...', 7),
(66, 'self_doubt', 'affective', 'Counter with evidence', 'Show proof of capability. Reference past successes. Build confidence.', 'Look at what you have already accomplished...', 8),
(67, 'external_locus', 'affective', 'Shift to internal attribution', 'Attribute success to effort. Highlight controllable factors.', 'Your effort made this happen - that is in your control...', 6),
(68, 'internal_locus', 'affective', 'Reinforce ownership', 'Emphasize personal agency. Connect effort to outcomes.', 'Your approach is working - you are driving this success...', 6),
(69, 'growth_mindset', 'affective', 'Leverage growth orientation', 'Emphasize learning from mistakes. Frame challenges as opportunities.', 'Great growth mindset! This challenge will make you stronger...', 6),
(70, 'fixed_mindset', 'affective', 'Introduce growth concepts', 'Show brain plasticity. Celebrate effort. Normalize struggle.', 'Your brain is literally growing new connections right now...', 7),

-- META-COGNITIVE PATTERNS (71-82)
(71, 'self_monitoring', 'meta_cognitive', 'Leverage self-awareness', 'Ask for self-assessment. Build on metacognitive skills.', 'What do you think about your understanding so far?', 6),
(72, 'planning_accuracy', 'meta_cognitive', 'Use planning strengths', 'Involve in planning. Set collaborative goals.', 'Let us plan this together - you are good at this...', 6),
(73, 'goal_specificity', 'meta_cognitive', 'Set clear specific goals', 'Define concrete objectives. Measure progress precisely.', 'Here is our specific goal for today...', 6),
(74, 'reflection_session', 'meta_cognitive', 'Include reflection time', 'Add reflection prompts. Review learning. Extract lessons.', 'Let us reflect on what we have learned...', 6),
(75, 'strategy_adapt', 'meta_cognitive', 'Encourage strategy switching', 'Try different approaches. Evaluate what works.', 'If this approach is not working, let us try another...', 6),
(76, 'help_seeking_timely', 'meta_cognitive', 'Reinforce help-seeking', 'Normalize asking for help. Provide accessible support.', 'Great that you are asking - that is a smart move...', 6),
(77, 'practice_spacing', 'meta_cognitive', 'Use spaced practice', 'Schedule reviews. Space repetitions. Avoid cramming.', 'We will revisit this in a few days for best retention...', 7),
(78, 'deliberate_practice', 'meta_cognitive', 'Focus on deliberate practice', 'Target weaknesses. Focused repetition. Immediate feedback.', 'Let us deliberately practice your weak spots...', 7),
(79, 'interleaving_pref', 'meta_cognitive', 'Use interleaved practice', 'Mix topics. Vary problem types. Build discrimination.', 'Let us mix different types to strengthen your skills...', 6),
(80, 'retrieval_pref', 'meta_cognitive', 'Use retrieval practice', 'Test before teaching. Practice recalling. Self-quizzing.', 'Before I explain, try to recall what you know...', 7),
(81, 'elaboration_pref', 'meta_cognitive', 'Use elaborative learning', 'Ask "why" and "how". Connect to prior knowledge.', 'Why do you think this works? Let us elaborate...', 6),
(82, 'dual_coding', 'meta_cognitive', 'Use dual coding', 'Combine words and visuals. Multiple representations.', 'Let me show this in words AND pictures...', 6),

-- PERFORMANCE PATTERNS (83-127) - Subject-specific mastery
(83, 'math_algebra', 'performance', 'Algebra-specific strategies', 'Use algebraic frameworks. Variable manipulation focus.', 'Applying your algebra strengths here...', 5),
(84, 'math_geometry', 'performance', 'Geometry-specific strategies', 'Visual proofs. Spatial reasoning. Diagram-heavy.', 'Your geometry intuition will help here...', 5),
(85, 'math_calculus', 'performance', 'Calculus-specific strategies', 'Limit concepts. Rate of change focus. Integration.', 'Building on your calculus foundation...', 5),
(86, 'math_statistics', 'performance', 'Statistics-specific strategies', 'Probability thinking. Data interpretation. Distribution focus.', 'Your stats skills apply here...', 5),
(87, 'math_trigonometry', 'performance', 'Trigonometry-specific strategies', 'Unit circle. Identity focus. Angle relationships.', 'Using your trig knowledge...', 5),
(88, 'physics_mechanics', 'performance', 'Mechanics-specific strategies', 'Force diagrams. Motion analysis. Energy conservation.', 'Your mechanics intuition is strong...', 5),
(89, 'physics_electromagnetism', 'performance', 'EM-specific strategies', 'Field visualization. Circuit analysis. Wave concepts.', 'Applying your EM understanding...', 5),
(90, 'physics_thermodynamics', 'performance', 'Thermo-specific strategies', 'Energy flow. Entropy concepts. State changes.', 'Your thermodynamics knowledge applies...', 5),
(91, 'physics_optics', 'performance', 'Optics-specific strategies', 'Ray diagrams. Wave behavior. Lens equations.', 'Your optics skills are relevant here...', 5),
(92, 'physics_modern', 'performance', 'Modern physics strategies', 'Quantum concepts. Relativistic thinking. Particle behavior.', 'Building on modern physics concepts...', 5),
(93, 'chemistry_organic', 'performance', 'Organic chemistry strategies', 'Reaction mechanisms. Functional groups. Synthesis.', 'Your organic chemistry knowledge helps...', 5),
(94, 'chemistry_inorganic', 'performance', 'Inorganic chemistry strategies', 'Periodic trends. Bonding. Coordination chemistry.', 'Applying inorganic concepts...', 5),
(95, 'chemistry_physical', 'performance', 'Physical chemistry strategies', 'Thermodynamics. Kinetics. Equilibrium.', 'Your physical chemistry base is strong...', 5),
(96, 'biology_cell', 'performance', 'Cell biology strategies', 'Organelle functions. Cell processes. Membrane transport.', 'Your cell biology knowledge applies...', 5),
(97, 'biology_genetics', 'performance', 'Genetics strategies', 'Inheritance patterns. Molecular genetics. Gene expression.', 'Building on your genetics understanding...', 5),
(98, 'biology_ecology', 'performance', 'Ecology strategies', 'Ecosystem concepts. Population dynamics. Biodiversity.', 'Your ecology knowledge is relevant...', 5),
(99, 'biology_human', 'performance', 'Human biology strategies', 'Organ systems. Physiology. Health concepts.', 'Applying your human biology knowledge...', 5),
(100, 'history_ancient', 'performance', 'Ancient history strategies', 'Chronological thinking. Civilization analysis. Primary sources.', 'Your ancient history base helps...', 5),
(101, 'history_medieval', 'performance', 'Medieval history strategies', 'Period context. Institutional analysis. Cultural factors.', 'Building on medieval history knowledge...', 5),
(102, 'history_modern', 'performance', 'Modern history strategies', 'Contemporary analysis. Global connections. Source criticism.', 'Your modern history skills apply...', 5),
(103, 'geography_physical', 'performance', 'Physical geography strategies', 'Landform analysis. Climate systems. Natural processes.', 'Using your physical geography knowledge...', 5),
(104, 'geography_human', 'performance', 'Human geography strategies', 'Population patterns. Urban analysis. Cultural geography.', 'Your human geography understanding helps...', 5),
(105, 'geography_economic', 'performance', 'Economic geography strategies', 'Resource distribution. Trade patterns. Development analysis.', 'Applying economic geography concepts...', 5),
(106, 'polity_constitution', 'performance', 'Constitutional strategies', 'Article analysis. Amendment interpretation. Judicial review.', 'Your constitutional knowledge is strong...', 5),
(107, 'polity_governance', 'performance', 'Governance strategies', 'Institutional analysis. Policy understanding. Administrative concepts.', 'Building on governance knowledge...', 5),
(108, 'economics_micro', 'performance', 'Microeconomics strategies', 'Market analysis. Consumer behavior. Firm theory.', 'Your micro foundation applies...', 5),
(109, 'economics_macro', 'performance', 'Macroeconomics strategies', 'National income. Monetary policy. Fiscal analysis.', 'Using your macro understanding...', 5),
(110, 'economics_indian', 'performance', 'Indian economy strategies', 'Development issues. Sector analysis. Policy understanding.', 'Your Indian economy knowledge helps...', 5),
(111, 'english_grammar', 'performance', 'Grammar strategies', 'Rule application. Sentence structure. Usage patterns.', 'Your grammar skills are solid...', 5),
(112, 'english_comprehension', 'performance', 'Comprehension strategies', 'Active reading. Inference. Critical analysis.', 'Using your comprehension strengths...', 5),
(113, 'english_writing', 'performance', 'Writing strategies', 'Structure. Argumentation. Expression.', 'Your writing skills apply here...', 5),
(114, 'general_knowledge', 'performance', 'GK strategies', 'Broad awareness. Connection making. Current context.', 'Your GK base is helpful here...', 5),
(115, 'current_affairs', 'performance', 'Current affairs strategies', 'News analysis. Trend identification. Impact assessment.', 'Your current affairs awareness helps...', 5),
(116, 'reasoning_logical', 'performance', 'Logical reasoning strategies', 'Pattern recognition. Deduction. Validity checking.', 'Your logical reasoning is strong...', 5),
(117, 'reasoning_analytical', 'performance', 'Analytical reasoning strategies', 'Data interpretation. Problem decomposition. Systematic analysis.', 'Your analytical skills apply...', 5),
(118, 'avg_time_per_question', 'performance', 'Time efficiency focus', 'Monitor pacing. Optimize time use. Identify slow spots.', 'Your time management is improving...', 4),
(119, 'first_try_global', 'performance', 'First attempt success focus', 'Build careful approach. Reduce careless errors. Quality first.', 'Your first-try accuracy is notable...', 4),
(120, 'session_completion_rate', 'performance', 'Completion focus', 'Track completion. Celebrate finishing. Encourage persistence.', 'Your completion rate is excellent...', 4),
(121, 'topic_switch_freq', 'performance', 'Topic switching management', 'Monitor switching. Encourage depth. Balance breadth.', 'Good balance of topics...', 4),
(122, 'hint_usage_rate', 'performance', 'Hint usage optimization', 'Strategic hint use. Independence building. Support when needed.', 'Smart use of hints...', 4),
(123, 'revision_frequency', 'performance', 'Revision habit building', 'Schedule reviews. Reinforce retention. Spaced practice.', 'Your revision habit is paying off...', 4),
(124, 'practice_consistency', 'performance', 'Practice consistency tracking', 'Regular practice. Streak building. Habit formation.', 'Your consistency is key to success...', 4),
(125, 'improvement_velocity', 'performance', 'Improvement rate tracking', 'Monitor progress. Celebrate gains. Identify accelerators.', 'Your improvement rate is impressive...', 4),
(126, 'mastery_retention', 'performance', 'Mastery retention focus', 'Long-term retention. Review scheduling. Consolidation.', 'You are retaining mastery well...', 4),
(127, 'cross_topic_transfer', 'performance', 'Cross-topic transfer focus', 'Connection making. Skill transfer. Generalization.', 'You are great at applying skills across topics...', 4);

-- =====================================================
-- FUNCTION: Calculate and update TOP 5 patterns
-- =====================================================

CREATE OR REPLACE FUNCTION public.calculate_top_5_patterns(p_student_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dna RECORD;
  v_all_patterns JSONB;
  v_top_5 JSONB;
BEGIN
  -- Get student DNA
  SELECT * INTO v_dna FROM student_learning_dna WHERE student_id = p_student_id;
  
  IF NOT FOUND THEN
    RETURN '[]'::JSONB;
  END IF;
  
  -- Combine all pattern categories with their IDs
  v_all_patterns := jsonb_build_object(
    'cognitive', v_dna.cognitive_patterns,
    'error_mastery', v_dna.error_mastery_patterns,
    'behavioral', v_dna.behavioral_patterns,
    'affective', v_dna.affective_patterns,
    'meta_cognitive', v_dna.meta_cognitive_patterns,
    'performance', v_dna.performance_patterns
  );
  
  -- Extract top 5 patterns with highest confidence
  WITH all_patterns AS (
    SELECT 
      key as pattern_name,
      value::numeric as confidence,
      'cognitive' as category
    FROM jsonb_each_text(v_dna.cognitive_patterns)
    UNION ALL
    SELECT 
      key as pattern_name,
      value::numeric as confidence,
      'error_mastery' as category
    FROM jsonb_each_text(v_dna.error_mastery_patterns)
    UNION ALL
    SELECT 
      key as pattern_name,
      value::numeric as confidence,
      'behavioral' as category
    FROM jsonb_each_text(v_dna.behavioral_patterns)
    UNION ALL
    SELECT 
      key as pattern_name,
      value::numeric as confidence,
      'affective' as category
    FROM jsonb_each_text(v_dna.affective_patterns)
    UNION ALL
    SELECT 
      key as pattern_name,
      value::numeric as confidence,
      'meta_cognitive' as category
    FROM jsonb_each_text(v_dna.meta_cognitive_patterns)
    UNION ALL
    SELECT 
      key as pattern_name,
      value::numeric as confidence,
      'performance' as category
    FROM jsonb_each_text(v_dna.performance_patterns)
  ),
  ranked_patterns AS (
    SELECT 
      pattern_name,
      confidence,
      category,
      ROW_NUMBER() OVER (ORDER BY confidence DESC) as rank
    FROM all_patterns
    WHERE confidence > 0.5  -- Only patterns above neutral
  )
  SELECT jsonb_agg(
    jsonb_build_object(
      'pattern_name', pattern_name,
      'confidence', ROUND(confidence::numeric, 2),
      'category', category
    )
  ) INTO v_top_5
  FROM ranked_patterns
  WHERE rank <= 5;
  
  -- Update the cached top_5_patterns
  UPDATE student_learning_dna
  SET top_5_patterns = COALESCE(v_top_5, '[]'::JSONB),
      last_dna_update = now()
  WHERE student_id = p_student_id;
  
  RETURN COALESCE(v_top_5, '[]'::JSONB);
END;
$$;

-- =====================================================
-- FUNCTION: Initialize DNA for new student
-- =====================================================

CREATE OR REPLACE FUNCTION public.initialize_student_dna(p_student_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dna_id UUID;
BEGIN
  INSERT INTO student_learning_dna (student_id)
  VALUES (p_student_id)
  ON CONFLICT (student_id) DO NOTHING
  RETURNING id INTO v_dna_id;
  
  IF v_dna_id IS NULL THEN
    SELECT id INTO v_dna_id FROM student_learning_dna WHERE student_id = p_student_id;
  END IF;
  
  RETURN v_dna_id;
END;
$$;