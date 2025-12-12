// LearningDNA 127-Pattern Adaptive Teaching Engine - Shared Utilities
// This module provides all DNA-related functions for tutors

// Using 'any' type for Supabase client to ensure compatibility across different versions
type SupabaseClient = any;

// =====================================================
// TYPE DEFINITIONS
// =====================================================

export interface PatternData {
  pattern_name: string;
  confidence: number;
  category: string;
  pattern_id?: number;
}

export interface StudentDNA {
  id: string;
  student_id: string;
  cognitive_patterns: Record<string, number>;
  error_mastery_patterns: Record<string, number>;
  behavioral_patterns: Record<string, number>;
  affective_patterns: Record<string, number>;
  meta_cognitive_patterns: Record<string, number>;
  performance_patterns: Record<string, number>;
  top_5_patterns: PatternData[];
  total_interactions: number;
  total_questions_answered: number;
  total_sessions: number;
  total_study_minutes: number;
  last_dna_update: string;
}

export interface TeachingAdaptation {
  pattern_id: number;
  pattern_name: string;
  pattern_category: string;
  teaching_strategy: string;
  prompt_modification: string;
  example_phrase: string;
  priority: number;
}

export interface DNAUpdateEvent {
  event_type: string;
  event_source?: string;
  subject?: string;
  topic?: string;
  event_data: Record<string, any>;
}

export interface DNAUpdateResult {
  patterns_changed: string[];
  confidence_changes: Record<string, number>;
  teaching_strategy_used: string;
  motivation_nudge: string;
  next_action?: string;
}

// =====================================================
// PATTERN ID MAPPING (for reference)
// =====================================================

export const PATTERN_ID_MAP: Record<string, number> = {
  // Cognitive (1-12)
  visual_diagram: 1, visual_spatial: 2, verbal_step: 3, verbal_analogy: 4,
  auditory_narration: 5, example_first: 6, theory_first: 7, abstract_concrete: 8,
  concrete_abstract: 9, fast_pacing: 10, slow_deliberate: 11, multimodal: 12,
  // Error/Mastery (13-37)
  conceptual_misunderstanding: 13, careless_calc: 14, misread_question: 15,
  time_management: 16, overconfidence: 17, underconfidence: 18,
  pattern_recognition_weak: 19, procedural_memory_weak: 20, first_try_success: 21,
  needs_2_attempts: 22, needs_3plus_attempts: 23, rapid_forgetting: 24,
  spaced_rep_resistance: 25, transfer_learning_weak: 26, prereq_gap: 27,
  sequencing_error: 28, multi_step_breakdown: 29, estimation_weak: 30,
  unit_conversion: 31, notation_confusion: 32, vocab_gap: 33, attention_breaks: 34,
  working_memory_overload: 35, interference_prior: 36, motivation_drop: 37,
  // Behavioral (38-55)
  morning_peak: 38, afternoon_peak: 39, evening_peak: 40, late_night_peak: 41,
  weekend_study: 42, weekday_study: 43, short_session: 44, medium_session: 45,
  long_session: 46, streak_consistency: 47, binge_study: 48, procrastination: 49,
  momentum_builder: 50, fatigue_accum: 51, distraction_sensitive: 52,
  task_switch_freq: 53, completion_obsession: 54, perfectionism_block: 55,
  // Affective (56-70)
  frustration_low: 56, frustration_high: 57, confidence_success: 58,
  confidence_failure: 59, anxiety_time_pressure: 60, boredom_easy: 61,
  engagement_challenge: 62, demotivation_plateau: 63, celebration_wins: 64,
  resilience_setbacks: 65, self_doubt: 66, external_locus: 67, internal_locus: 68,
  growth_mindset: 69, fixed_mindset: 70,
  // Meta-Cognitive (71-82)
  self_monitoring: 71, planning_accuracy: 72, goal_specificity: 73,
  reflection_session: 74, strategy_adapt: 75, help_seeking_timely: 76,
  practice_spacing: 77, deliberate_practice: 78, interleaving_pref: 79,
  retrieval_pref: 80, elaboration_pref: 81, dual_coding: 82,
  // Performance (83-127)
  math_algebra: 83, math_geometry: 84, math_calculus: 85, math_statistics: 86,
  math_trigonometry: 87, physics_mechanics: 88, physics_electromagnetism: 89,
  physics_thermodynamics: 90, physics_optics: 91, physics_modern: 92,
  chemistry_organic: 93, chemistry_inorganic: 94, chemistry_physical: 95,
  biology_cell: 96, biology_genetics: 97, biology_ecology: 98, biology_human: 99,
  history_ancient: 100, history_medieval: 101, history_modern: 102,
  geography_physical: 103, geography_human: 104, geography_economic: 105,
  polity_constitution: 106, polity_governance: 107, economics_micro: 108,
  economics_macro: 109, economics_indian: 110, english_grammar: 111,
  english_comprehension: 112, english_writing: 113, general_knowledge: 114,
  current_affairs: 115, reasoning_logical: 116, reasoning_analytical: 117,
  avg_time_per_question: 118, first_try_global: 119, session_completion_rate: 120,
  topic_switch_freq: 121, hint_usage_rate: 122, revision_frequency: 123,
  practice_consistency: 124, improvement_velocity: 125, mastery_retention: 126,
  cross_topic_transfer: 127
};

// Reverse map for ID to name
export const PATTERN_NAME_MAP: Record<number, string> = Object.fromEntries(
  Object.entries(PATTERN_ID_MAP).map(([name, id]) => [id, name])
);

// Category mapping
export const PATTERN_CATEGORY_MAP: Record<string, string> = {
  cognitive_patterns: 'cognitive',
  error_mastery_patterns: 'error_mastery',
  behavioral_patterns: 'behavioral',
  affective_patterns: 'affective',
  meta_cognitive_patterns: 'meta_cognitive',
  performance_patterns: 'performance'
};

// =====================================================
// CORE FUNCTIONS
// =====================================================

/**
 * Get or initialize student DNA
 */
export async function getStudentDNA(
  supabase: SupabaseClient,
  studentId: string
): Promise<StudentDNA | null> {
  // Try to get existing DNA
  const { data: existingDNA, error: fetchError } = await supabase
    .from('student_learning_dna')
    .select('*')
    .eq('student_id', studentId)
    .maybeSingle();

  if (fetchError) {
    console.error('Error fetching student DNA:', fetchError);
    return null;
  }

  if (existingDNA) {
    return existingDNA as StudentDNA;
  }

  // Initialize new DNA for student
  const { data: newDNA, error: insertError } = await supabase
    .from('student_learning_dna')
    .insert({ student_id: studentId })
    .select()
    .single();

  if (insertError) {
    console.error('Error initializing student DNA:', insertError);
    return null;
  }

  return newDNA as StudentDNA;
}

/**
 * Extract TOP 5 patterns from DNA with highest confidence
 */
export function extractTop5Patterns(dna: StudentDNA): PatternData[] {
  const allPatterns: PatternData[] = [];

  // Helper to add patterns from a category
  const addPatterns = (patterns: Record<string, number>, category: string) => {
    for (const [name, confidence] of Object.entries(patterns)) {
      // Include patterns at or above neutral (0.5) to allow first interactions to register
      if (confidence >= 0.5) {
        allPatterns.push({
          pattern_name: name,
          confidence: confidence,
          category: category,
          pattern_id: PATTERN_ID_MAP[name]
        });
      }
    }
  };

  addPatterns(dna.cognitive_patterns, 'cognitive');
  addPatterns(dna.error_mastery_patterns, 'error_mastery');
  addPatterns(dna.behavioral_patterns, 'behavioral');
  addPatterns(dna.affective_patterns, 'affective');
  addPatterns(dna.meta_cognitive_patterns, 'meta_cognitive');
  addPatterns(dna.performance_patterns, 'performance');

  // Sort by confidence descending and take top 5
  return allPatterns
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);
}

/**
 * Get teaching adaptations for given patterns
 */
export async function getTeachingAdaptations(
  supabase: SupabaseClient,
  patternNames: string[]
): Promise<TeachingAdaptation[]> {
  if (patternNames.length === 0) return [];

  const { data, error } = await supabase
    .from('dna_teaching_adaptations')
    .select('*')
    .in('pattern_name', patternNames)
    .eq('is_active', true)
    .order('priority', { ascending: false });

  if (error) {
    console.error('Error fetching teaching adaptations:', error);
    return [];
  }

  return data as TeachingAdaptation[];
}

/**
 * Generate DNA-driven teaching prompt from TOP 5 patterns
 */
export async function generateDNAPrompt(
  supabase: SupabaseClient,
  top5Patterns: PatternData[]
): Promise<string> {
  if (top5Patterns.length === 0) {
    return '';
  }

  // Get adaptations for these patterns
  const patternNames = top5Patterns.map(p => p.pattern_name);
  const adaptations = await getTeachingAdaptations(supabase, patternNames);

  // Build the DNA prompt section
  const patternsList = top5Patterns.map(p => 
    `- **${p.pattern_name.replace(/_/g, ' ')}**: ${(p.confidence * 100).toFixed(0)}% confidence (${p.category})`
  ).join('\n');

  const adaptationsList = adaptations.slice(0, 5).map(a => 
    `- ${a.prompt_modification}`
  ).join('\n');

  const examplePhrases = adaptations.slice(0, 3).map(a => 
    `  - "${a.example_phrase}"`
  ).join('\n');

  return `
## 🧬 LEARNINGDNA PERSONALIZATION (MANDATORY!)

This student's TOP 5 learning patterns are:
${patternsList}

### TEACHING ADAPTATIONS YOU MUST APPLY:
${adaptationsList}

### YOU MUST explicitly reference these patterns using phrases like:
${examplePhrases}

### IMPORTANT DNA RULES:
- Heavy adaptation for patterns with confidence ≥70%
- Light adaptation for patterns with confidence 50-70%
- Always acknowledge the student's learning DNA in your response
- Track and mention any improvements: "Your [pattern] is improving!"
`;
}

/**
 * Determine which patterns to update based on event type
 */
export function getPatternUpdateTargets(eventType: string): {
  categories: string[];
  patterns: string[];
} {
  switch (eventType) {
    case 'question_answered':
      return {
        categories: ['error_mastery_patterns', 'performance_patterns', 'cognitive_patterns', 'meta_cognitive_patterns'],
        patterns: ['first_try_success', 'needs_2_attempts', 'needs_3plus_attempts', 
                   'careless_calc', 'conceptual_misunderstanding', 'first_try_global',
                   'visual_diagram', 'visual_spatial', 'example_first', 'verbal_step',
                   'slow_deliberate', 'dual_coding']
      };
    case 'session_start':
    case 'session_end':
      return {
        categories: ['behavioral_patterns'],
        patterns: ['morning_peak', 'afternoon_peak', 'evening_peak', 'late_night_peak',
                   'weekend_study', 'weekday_study', 'short_session', 'medium_session', 
                   'long_session', 'streak_consistency']
      };
    case 'explanation_request':
      return {
        categories: ['cognitive_patterns', 'meta_cognitive_patterns'],
        patterns: ['visual_diagram', 'visual_spatial', 'verbal_step', 'example_first', 
                   'theory_first', 'concrete_abstract', 'slow_deliberate', 'dual_coding',
                   'help_seeking_timely', 'reflection_session', 'self_monitoring', 
                   'multi_step_breakdown']
      };
    case 'hint_used':
    case 'skip':
    case 'retry':
      return {
        categories: ['affective_patterns', 'meta_cognitive_patterns'],
        patterns: ['frustration_high', 'help_seeking_timely', 'underconfidence',
                   'working_memory_overload']
      };
    case 'time_taken_long':
      return {
        categories: ['error_mastery_patterns', 'behavioral_patterns'],
        patterns: ['time_management', 'attention_breaks', 'working_memory_overload']
      };
    // Response time tracking for questions
    case 'response_time':
      return {
        categories: ['cognitive_patterns', 'error_mastery_patterns', 'performance_patterns'],
        patterns: ['fast_pacing', 'slow_deliberate', 'time_management', 
                   'avg_time_per_question', 'working_memory_overload', 'attention_breaks']
      };
    // Error pattern tracking - categorizes types of mistakes
    case 'error_pattern':
      return {
        categories: ['error_mastery_patterns', 'cognitive_patterns', 'affective_patterns'],
        patterns: ['careless_calc', 'conceptual_misunderstanding', 'misread_question',
                   'procedural_memory_weak', 'prereq_gap', 'notation_confusion',
                   'vocab_gap', 'unit_conversion', 'sequencing_error', 'estimation_weak',
                   'working_memory_overload', 'attention_breaks', 'frustration_high']
      };
    // Practice pattern tracking - study habits and practice behaviors
    case 'practice_session':
      return {
        categories: ['meta_cognitive_patterns', 'behavioral_patterns', 'performance_patterns'],
        patterns: ['practice_consistency', 'deliberate_practice', 'revision_frequency',
                   'practice_spacing', 'interleaving_pref', 'retrieval_pref', 
                   'streak_consistency', 'binge_study', 'procrastination',
                   'momentum_builder', 'completion_obsession']
      };
    // Topic review/revision tracking
    case 'topic_review':
      return {
        categories: ['meta_cognitive_patterns', 'performance_patterns', 'error_mastery_patterns'],
        patterns: ['revision_frequency', 'practice_spacing', 'spaced_rep_resistance',
                   'rapid_forgetting', 'mastery_retention', 'retrieval_pref']
      };
    case 'mastery_test_completed':
      return {
        categories: ['error_mastery_patterns', 'performance_patterns', 'affective_patterns'],
        patterns: ['first_try_success', 'conceptual_misunderstanding', 'confidence_success',
                   'confidence_failure', 'mastery_retention']
      };
    // NEW: concept_struggle - when student struggles with a concept
    case 'concept_struggle':
      return {
        categories: ['error_mastery_patterns', 'affective_patterns'],
        patterns: ['conceptual_misunderstanding', 'prereq_gap', 'transfer_learning_weak',
                   'working_memory_overload', 'frustration_high', 'underconfidence']
      };
    // NEW: mastery_achieved - when student passes a mastery test
    case 'mastery_achieved':
      return {
        categories: ['affective_patterns', 'performance_patterns', 'meta_cognitive_patterns'],
        patterns: ['confidence_success', 'growth_mindset', 'resilience_setbacks', 
                   'celebration_wins', 'mastery_retention', 'improvement_velocity',
                   'deliberate_practice', 'self_monitoring']
      };
    // NEW: mastery_failed - when student fails a mastery test
    case 'mastery_failed':
      return {
        categories: ['affective_patterns', 'error_mastery_patterns', 'meta_cognitive_patterns'],
        patterns: ['confidence_failure', 'frustration_high', 'demotivation_plateau',
                   'self_doubt', 'conceptual_misunderstanding', 'rapid_forgetting',
                   'help_seeking_timely', 'strategy_adapt']
      };
    default:
      return { categories: [], patterns: [] };
  }
}

/**
 * Calculate confidence adjustment based on event outcome
 */
export function calculateConfidenceAdjustment(
  currentConfidence: number,
  isPositive: boolean,
  strength: number = 0.05 // Default adjustment strength
): number {
  const adjustment = isPositive ? strength : -strength;
  const newConfidence = currentConfidence + adjustment;
  
  // Clamp between 0.1 and 0.95 (never fully certain)
  return Math.max(0.1, Math.min(0.95, newConfidence));
}

/**
 * Update student DNA based on an event
 */
export async function updateDNAFromEvent(
  supabase: SupabaseClient,
  studentId: string,
  event: DNAUpdateEvent
): Promise<DNAUpdateResult> {
  const startTime = Date.now();
  const logPrefix = `🧬 DNA[${event.event_type}]`;
  
  console.log(`${logPrefix} Starting update for student: ${studentId.substring(0, 8)}...`);
  console.log(`${logPrefix} Event details:`, {
    source: event.event_source,
    subject: event.subject,
    topic: event.topic,
    dataKeys: Object.keys(event.event_data || {})
  });

  const result: DNAUpdateResult = {
    patterns_changed: [],
    confidence_changes: {},
    teaching_strategy_used: '',
    motivation_nudge: ''
  };

  // Get current DNA
  const dna = await getStudentDNA(supabase, studentId);
  if (!dna) {
    console.error(`${logPrefix} ❌ Failed to get student DNA - student may not exist`);
    return result;
  }
  
  console.log(`${logPrefix} Current DNA stats:`, {
    totalInteractions: dna.total_interactions,
    totalQuestions: dna.total_questions_answered,
    totalSessions: dna.total_sessions,
    lastUpdate: dna.last_dna_update
  });

  const { categories, patterns } = getPatternUpdateTargets(event.event_type);
  
  if (categories.length === 0) {
    console.warn(`${logPrefix} ⚠️ No pattern targets found for event type: ${event.event_type}`);
    return result;
  }
  
  console.log(`${logPrefix} Target categories: [${categories.join(', ')}]`);
  console.log(`${logPrefix} Target patterns (${patterns.length}): [${patterns.slice(0, 5).join(', ')}${patterns.length > 5 ? '...' : ''}]`);

  const confidenceBefore: Record<string, number> = {};
  const updates: Record<string, Record<string, number>> = {};

  // Process updates based on event type and data
  for (const category of categories) {
    const categoryData = dna[category as keyof StudentDNA] as Record<string, number>;
    if (!categoryData) continue;

    updates[category] = { ...categoryData };

    for (const patternName of patterns) {
      if (categoryData[patternName] === undefined) continue;

      const currentConfidence = categoryData[patternName];
      confidenceBefore[patternName] = currentConfidence;

      // Determine adjustment based on event data
      let isPositive = false;
      let strength = 0.05;

      switch (event.event_type) {
        case 'question_answered':
          isPositive = event.event_data.is_correct === true;
          if (patternName === 'first_try_success') {
            isPositive = event.event_data.is_correct && event.event_data.attempt === 1;
          }
          if (patternName === 'careless_calc') {
            isPositive = !(event.event_data.error_type === 'calculation');
          }
          if (patternName === 'conceptual_misunderstanding') {
            isPositive = !(event.event_data.error_type === 'conceptual');
          }
          // Process cognitive preferences from tutor interactions
          if (event.event_data.prefers_visual && (patternName === 'visual_diagram' || patternName === 'visual_spatial')) {
            isPositive = true;
            strength = 0.06;
          }
          if (event.event_data.prefers_example && patternName === 'example_first') {
            isPositive = true;
            strength = 0.06;
          }
          if (event.event_data.prefers_step_by_step && (patternName === 'verbal_step' || patternName === 'slow_deliberate')) {
            isPositive = true;
            strength = 0.06;
          }
          if (event.event_data.has_image && patternName === 'dual_coding') {
            isPositive = true;
            strength = 0.05;
          }
          break;

        case 'explanation_request':
          // Explanation requests reveal cognitive preferences
          strength = 0.05;
          // Visual learner indicators
          if (event.event_data.prefers_visual) {
            if (patternName === 'visual_diagram') isPositive = true;
            if (patternName === 'visual_spatial') isPositive = true;
            if (patternName === 'dual_coding') isPositive = true;
          }
          // Example-first learner indicators
          if (event.event_data.prefers_example) {
            if (patternName === 'example_first') isPositive = true;
            if (patternName === 'concrete_abstract') isPositive = true;
          }
          // Step-by-step learner indicators
          if (event.event_data.prefers_step_by_step) {
            if (patternName === 'verbal_step') isPositive = true;
            if (patternName === 'slow_deliberate') isPositive = true;
            if (patternName === 'multi_step_breakdown') isPositive = false; // They're good at multi-step when they ask for it
          }
          // Help-seeking is positive when asking for explanations
          if (patternName === 'help_seeking_timely') isPositive = true;
          // Reflection/self-monitoring is positive when seeking explanations
          if (patternName === 'reflection_session') isPositive = true;
          if (patternName === 'self_monitoring') isPositive = true;
          break;

        case 'session_start':
        case 'session_end':
          const hour = new Date().getHours();
          if (patternName === 'morning_peak') isPositive = hour >= 5 && hour < 12;
          if (patternName === 'afternoon_peak') isPositive = hour >= 12 && hour < 17;
          if (patternName === 'evening_peak') isPositive = hour >= 17 && hour < 21;
          if (patternName === 'late_night_peak') isPositive = hour >= 21 || hour < 5;
          
          const day = new Date().getDay();
          if (patternName === 'weekend_study') isPositive = day === 0 || day === 6;
          if (patternName === 'weekday_study') isPositive = day >= 1 && day <= 5;
          
          if (event.event_type === 'session_end' && event.event_data.duration_minutes) {
            const duration = event.event_data.duration_minutes;
            if (patternName === 'short_session') isPositive = duration < 20;
            if (patternName === 'medium_session') isPositive = duration >= 20 && duration < 45;
            if (patternName === 'long_session') isPositive = duration >= 45;
          }
          break;

        case 'hint_used':
          if (patternName === 'help_seeking_timely') isPositive = true;
          if (patternName === 'frustration_high') isPositive = false; // Hints reduce frustration tracking
          if (patternName === 'underconfidence') isPositive = false; // Needing hints shows underconfidence
          if (patternName === 'working_memory_overload') isPositive = false;
          strength = 0.03;
          break;

        case 'skip':
          // Skipping indicates struggle/frustration
          if (patternName === 'frustration_high') isPositive = true;
          if (patternName === 'help_seeking_timely') isPositive = false;
          if (patternName === 'underconfidence') isPositive = true;
          if (patternName === 'working_memory_overload') isPositive = true;
          strength = 0.04;
          break;

        case 'retry':
          // Retrying shows persistence but also struggle
          if (patternName === 'help_seeking_timely') isPositive = true; // Trying again is good
          if (patternName === 'frustration_high') isPositive = false; // Persistence reduces frustration signal
          if (patternName === 'underconfidence') isPositive = false; // Retrying shows effort
          if (patternName === 'working_memory_overload') isPositive = true;
          strength = 0.03;
          break;

        case 'time_taken_long':
          // Taking too long indicates issues
          if (patternName === 'time_management') isPositive = false;
          if (patternName === 'attention_breaks') isPositive = true;
          if (patternName === 'working_memory_overload') isPositive = true;
          strength = 0.04;
          break;

        // Response time tracking - measures how quickly student answers
        case 'response_time':
          const responseTimeSeconds = event.event_data.response_time_seconds || 0;
          const expectedTimeSeconds = event.event_data.expected_time_seconds || 60;
          const wasCorrect = event.event_data.is_correct === true;
          const timeRatio = responseTimeSeconds / expectedTimeSeconds;
          
          strength = 0.04;
          
          // Fast response (< 50% of expected time)
          if (timeRatio < 0.5) {
            if (patternName === 'fast_pacing') {
              isPositive = true;
              strength = 0.06;
            }
            if (patternName === 'slow_deliberate') isPositive = false;
            // Fast + correct = good time management
            if (patternName === 'time_management') isPositive = wasCorrect;
            // Fast + incorrect = might indicate rushing/carelessness
            if (patternName === 'avg_time_per_question') {
              isPositive = wasCorrect; // Good if fast and correct
              strength = wasCorrect ? 0.05 : 0.03;
            }
          }
          // Moderate response (50-150% of expected time)
          else if (timeRatio >= 0.5 && timeRatio <= 1.5) {
            if (patternName === 'time_management') isPositive = true;
            if (patternName === 'avg_time_per_question') isPositive = true;
            // Moderate pacing indicates balanced approach
            if (patternName === 'slow_deliberate') isPositive = timeRatio > 1.0;
            if (patternName === 'fast_pacing') isPositive = timeRatio < 1.0;
          }
          // Slow response (> 150% of expected time)
          else if (timeRatio > 1.5) {
            if (patternName === 'slow_deliberate') {
              isPositive = true;
              strength = 0.05;
            }
            if (patternName === 'fast_pacing') isPositive = false;
            if (patternName === 'time_management') isPositive = false;
            // Very slow might indicate struggle
            if (timeRatio > 2.0) {
              if (patternName === 'working_memory_overload') isPositive = true;
              if (patternName === 'attention_breaks') isPositive = true;
              strength = 0.05;
            }
          }
          break;

        // Error pattern tracking - categorizes types of mistakes
        case 'error_pattern':
          const errorType = event.event_data.error_type || 'unknown';
          const errorSeverity = event.event_data.severity || 'medium'; // low, medium, high
          const isRecurring = event.event_data.is_recurring === true;
          
          // Base strength, increase for recurring errors
          strength = isRecurring ? 0.08 : 0.05;
          if (errorSeverity === 'high') strength += 0.02;
          if (errorSeverity === 'low') strength -= 0.02;
          
          // Map error types to specific patterns
          switch (errorType) {
            case 'calculation':
            case 'arithmetic':
              if (patternName === 'careless_calc') isPositive = true;
              if (patternName === 'attention_breaks') isPositive = true;
              break;
            case 'conceptual':
            case 'understanding':
              if (patternName === 'conceptual_misunderstanding') isPositive = true;
              if (patternName === 'prereq_gap') isPositive = true;
              break;
            case 'misread':
            case 'reading':
              if (patternName === 'misread_question') isPositive = true;
              if (patternName === 'attention_breaks') isPositive = true;
              break;
            case 'procedural':
            case 'steps':
              if (patternName === 'procedural_memory_weak') isPositive = true;
              if (patternName === 'sequencing_error') isPositive = true;
              break;
            case 'prerequisite':
            case 'foundation':
              if (patternName === 'prereq_gap') isPositive = true;
              if (patternName === 'conceptual_misunderstanding') isPositive = true;
              break;
            case 'notation':
            case 'symbol':
              if (patternName === 'notation_confusion') isPositive = true;
              if (patternName === 'vocab_gap') isPositive = true;
              break;
            case 'vocabulary':
            case 'terminology':
              if (patternName === 'vocab_gap') isPositive = true;
              break;
            case 'unit':
            case 'conversion':
              if (patternName === 'unit_conversion') isPositive = true;
              if (patternName === 'careless_calc') isPositive = true;
              break;
            case 'sequence':
            case 'order':
              if (patternName === 'sequencing_error') isPositive = true;
              if (patternName === 'procedural_memory_weak') isPositive = true;
              break;
            case 'estimation':
            case 'approximation':
              if (patternName === 'estimation_weak') isPositive = true;
              break;
            case 'memory':
            case 'recall':
              if (patternName === 'working_memory_overload') isPositive = true;
              if (patternName === 'rapid_forgetting') isPositive = true;
              break;
            default:
              // Unknown error type - mild impact on general patterns
              if (patternName === 'attention_breaks') isPositive = true;
              strength = 0.03;
          }
          
          // Recurring errors increase frustration
          if (isRecurring && patternName === 'frustration_high') {
            isPositive = true;
            strength = 0.06;
          }
          break;

        // Practice session tracking - study habits and practice behaviors
        case 'practice_session':
          const questionsAttempted = event.event_data.questions_attempted || 0;
          const sessionDuration = event.event_data.duration_minutes || 0;
          const topicsCovered = event.event_data.topics_covered || 1;
          const daysSinceLastPractice = event.event_data.days_since_last || 0;
          const isConsecutiveDay = event.event_data.is_consecutive_day === true;
          const practiceType = event.event_data.practice_type || 'general'; // general, targeted, review, mixed
          
          strength = 0.05;
          
          // Streak/consistency tracking
          if (isConsecutiveDay) {
            if (patternName === 'streak_consistency') {
              isPositive = true;
              strength = 0.07;
            }
            if (patternName === 'practice_consistency') isPositive = true;
            if (patternName === 'procrastination') isPositive = false;
            if (patternName === 'momentum_builder') isPositive = true;
          } else if (daysSinceLastPractice > 3) {
            if (patternName === 'procrastination') isPositive = true;
            if (patternName === 'streak_consistency') isPositive = false;
            if (patternName === 'practice_consistency') isPositive = false;
          }
          
          // Session intensity
          if (sessionDuration > 60) {
            if (patternName === 'binge_study') isPositive = true;
            if (patternName === 'deliberate_practice') isPositive = questionsAttempted > 10;
          } else if (sessionDuration >= 20 && sessionDuration <= 45) {
            if (patternName === 'deliberate_practice') isPositive = true;
            if (patternName === 'practice_spacing') isPositive = true;
          }
          
          // Topic coverage (interleaving vs blocked)
          if (topicsCovered > 2) {
            if (patternName === 'interleaving_pref') isPositive = true;
          }
          
          // Practice type
          if (practiceType === 'review' || practiceType === 'revision') {
            if (patternName === 'revision_frequency') isPositive = true;
            if (patternName === 'retrieval_pref') isPositive = true;
          }
          if (practiceType === 'targeted') {
            if (patternName === 'deliberate_practice') isPositive = true;
          }
          
          // Completion behavior
          if (event.event_data.completed_all === true) {
            if (patternName === 'completion_obsession') isPositive = true;
          }
          break;

        // Topic review/revision tracking
        case 'topic_review':
          const daysSinceLearn = event.event_data.days_since_learned || 0;
          const retentionScore = event.event_data.retention_score || 0; // 0-100
          const isScheduledReview = event.event_data.is_scheduled === true;
          
          strength = 0.05;
          
          // Spaced repetition compliance
          if (isScheduledReview) {
            if (patternName === 'practice_spacing') isPositive = true;
            if (patternName === 'spaced_rep_resistance') isPositive = false;
            strength = 0.06;
          } else {
            if (patternName === 'spaced_rep_resistance') isPositive = daysSinceLearn > 7;
          }
          
          // Retention performance
          if (retentionScore >= 80) {
            if (patternName === 'mastery_retention') isPositive = true;
            if (patternName === 'rapid_forgetting') isPositive = false;
          } else if (retentionScore < 50) {
            if (patternName === 'rapid_forgetting') isPositive = true;
            if (patternName === 'mastery_retention') isPositive = false;
            strength = 0.06;
          }
          
          // Review frequency
          if (patternName === 'revision_frequency') isPositive = true;
          if (patternName === 'retrieval_pref') isPositive = true;
          break;

        case 'mastery_test_completed':
          isPositive = event.event_data.passed === true;
          strength = 0.08; // Stronger signal for mastery tests
          if (patternName === 'confidence_success') isPositive = event.event_data.passed;
          if (patternName === 'confidence_failure') isPositive = !event.event_data.passed;
          break;

        // NEW: concept_struggle - student is struggling with understanding
        case 'concept_struggle':
          strength = 0.06;
          // All these patterns increase when struggling
          if (patternName === 'conceptual_misunderstanding') isPositive = true;
          if (patternName === 'prereq_gap') isPositive = true;
          if (patternName === 'transfer_learning_weak') isPositive = true;
          if (patternName === 'working_memory_overload') isPositive = true;
          if (patternName === 'frustration_high') isPositive = true;
          if (patternName === 'underconfidence') isPositive = true;
          break;

        // NEW: mastery_achieved - student passed mastery test
        case 'mastery_achieved':
          strength = 0.10; // Strong positive signal
          isPositive = true; // Most patterns should increase positively
          if (patternName === 'confidence_success') isPositive = true;
          if (patternName === 'growth_mindset') isPositive = true;
          if (patternName === 'resilience_setbacks') isPositive = true;
          if (patternName === 'celebration_wins') isPositive = true;
          if (patternName === 'mastery_retention') isPositive = true;
          if (patternName === 'improvement_velocity') isPositive = true;
          if (patternName === 'deliberate_practice') isPositive = true;
          if (patternName === 'self_monitoring') isPositive = true;
          break;

        // NEW: mastery_failed - student failed mastery test
        case 'mastery_failed':
          strength = 0.07;
          // Track negative patterns
          if (patternName === 'confidence_failure') isPositive = true; // Increases failure tracking
          if (patternName === 'frustration_high') isPositive = true;
          if (patternName === 'demotivation_plateau') isPositive = true;
          if (patternName === 'self_doubt') isPositive = true;
          if (patternName === 'conceptual_misunderstanding') isPositive = true;
          if (patternName === 'rapid_forgetting') isPositive = true;
          // Track positive coping behaviors if present
          if (patternName === 'help_seeking_timely') isPositive = event.event_data.sought_help === true;
          if (patternName === 'strategy_adapt') isPositive = event.event_data.will_retry === true;
          break;

        default:
          isPositive = event.event_data.success === true;
      }

      const newConfidence = calculateConfidenceAdjustment(currentConfidence, isPositive, strength);
      
      if (newConfidence !== currentConfidence) {
        updates[category][patternName] = newConfidence;
        result.patterns_changed.push(patternName);
        result.confidence_changes[patternName] = Math.round(newConfidence * 100) / 100;
      }
    }
  }

  // Apply updates to database
  if (result.patterns_changed.length > 0) {
    console.log(`${logPrefix} ✅ Patterns changed (${result.patterns_changed.length}):`, 
      result.patterns_changed.map(p => `${p}: ${confidenceBefore[p]?.toFixed(2)} → ${result.confidence_changes[p]?.toFixed(2)}`).join(', ')
    );
    
    const updatePayload: Record<string, any> = {
      total_interactions: dna.total_interactions + 1,
      last_dna_update: new Date().toISOString()
    };

    for (const [category, data] of Object.entries(updates)) {
      updatePayload[category] = data;
    }

    // Increment specific counters based on event type
    if (event.event_type === 'question_answered') {
      updatePayload.total_questions_answered = dna.total_questions_answered + 1;
    }
    if (event.event_type === 'session_end') {
      updatePayload.total_sessions = dna.total_sessions + 1;
      if (event.event_data.duration_minutes) {
        updatePayload.total_study_minutes = dna.total_study_minutes + event.event_data.duration_minutes;
      }
    }
    if (event.event_type === 'practice_session') {
      updatePayload.total_sessions = dna.total_sessions + 1;
    }

    console.log(`${logPrefix} Updating database with payload keys: [${Object.keys(updatePayload).join(', ')}]`);

    const { error: updateError } = await supabase
      .from('student_learning_dna')
      .update(updatePayload)
      .eq('student_id', studentId);

    if (updateError) {
      console.error(`${logPrefix} ❌ Database update failed:`, updateError);
    } else {
      console.log(`${logPrefix} ✅ Database update successful`);
    }

    // Recalculate TOP 5 patterns
    console.log(`${logPrefix} Recalculating top 5 patterns...`);
    const { error: rpcError } = await supabase.rpc('calculate_top_5_patterns', { p_student_id: studentId });
    if (rpcError) {
      console.error(`${logPrefix} ⚠️ Top 5 recalculation failed:`, rpcError);
    }

    // Log the event to history
    const { error: logError } = await supabase.from('dna_update_events').insert({
      student_id: studentId,
      event_type: event.event_type,
      event_source: event.event_source,
      subject: event.subject,
      topic: event.topic,
      patterns_changed: result.patterns_changed,
      confidence_before: confidenceBefore,
      confidence_after: result.confidence_changes,
      teaching_strategy_used: result.teaching_strategy_used,
      event_data: event.event_data
    });
    
    if (logError) {
      console.error(`${logPrefix} ⚠️ Event logging failed:`, logError);
    }
  } else {
    console.log(`${logPrefix} ℹ️ No pattern changes detected for this event`);
  }

  // Generate motivation nudge based on patterns
  result.motivation_nudge = generateMotivationNudge(dna, event);
  result.teaching_strategy_used = generateTeachingStrategyName(result.patterns_changed);

  const duration = Date.now() - startTime;
  console.log(`${logPrefix} ✅ Complete in ${duration}ms | Changed: ${result.patterns_changed.length} patterns | Strategy: ${result.teaching_strategy_used || 'none'}`);

  return result;
}

/**
 * Generate motivation nudge based on student DNA and current event
 */
function generateMotivationNudge(dna: StudentDNA, event: DNAUpdateEvent): string {
  const nudges: string[] = [];

  // Time-based nudges
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12 && dna.behavioral_patterns.morning_peak > 0.6) {
    nudges.push("Perfect morning study time! Your brain is at peak performance.");
  } else if (hour >= 17 && hour < 21 && dna.behavioral_patterns.evening_peak > 0.6) {
    nudges.push("Great evening session! This is your productive time.");
  }

  // Streak nudges
  if (dna.behavioral_patterns.streak_consistency > 0.7) {
    nudges.push("Your consistency is impressive! Keep the streak going!");
  }

  // Success nudges
  if (event.event_type === 'question_answered' && event.event_data.is_correct) {
    if (dna.error_mastery_patterns.first_try_success > 0.7) {
      nudges.push("First try success again! You're on fire!");
    }
  }

  // Improvement nudges
  if (dna.performance_patterns.improvement_velocity > 0.7) {
    nudges.push("Your improvement rate is impressive! Keep this momentum!");
  }

  // Return a random nudge or default
  if (nudges.length > 0) {
    return nudges[Math.floor(Math.random() * nudges.length)];
  }

  return "Keep learning! Every session makes you stronger.";
}

/**
 * Generate teaching strategy name from changed patterns
 */
function generateTeachingStrategyName(patterns: string[]): string {
  if (patterns.length === 0) return 'default_adaptive';
  
  const strategyParts: string[] = [];
  
  if (patterns.some(p => p.includes('visual'))) strategyParts.push('visual');
  if (patterns.some(p => p.includes('example'))) strategyParts.push('example');
  if (patterns.some(p => p.includes('slow') || p.includes('deliberate'))) strategyParts.push('slow_pacing');
  if (patterns.some(p => p.includes('fast'))) strategyParts.push('fast_pacing');
  if (patterns.some(p => p.includes('conceptual'))) strategyParts.push('foundation_rebuild');
  
  return strategyParts.length > 0 ? strategyParts.join('_') : 'adaptive_mixed';
}

/**
 * Format complete DNA output for tutor response
 */
export function formatDNAOutput(
  updateResult: DNAUpdateResult,
  nextAction?: string
): Record<string, any> {
  return {
    patterns_changed: updateResult.patterns_changed,
    confidence_changes: updateResult.confidence_changes,
    next_action: nextAction || 'Continue learning',
    motivation_nudge: updateResult.motivation_nudge,
    teaching_strategy_used: updateResult.teaching_strategy_used
  };
}

/**
 * Get complete DNA context for a student (for tutors to use)
 */
export async function getDNAContext(
  supabase: SupabaseClient,
  studentId: string
): Promise<{
  dna: StudentDNA | null;
  top5: PatternData[];
  prompt: string;
  adaptations: TeachingAdaptation[];
}> {
  const dna = await getStudentDNA(supabase, studentId);
  
  if (!dna) {
    return { dna: null, top5: [], prompt: '', adaptations: [] };
  }

  // Use cached top_5 or extract fresh
  const top5 = dna.top_5_patterns.length > 0 
    ? dna.top_5_patterns 
    : extractTop5Patterns(dna);

  const prompt = await generateDNAPrompt(supabase, top5);
  const adaptations = await getTeachingAdaptations(
    supabase, 
    top5.map(p => p.pattern_name)
  );

  return { dna, top5, prompt, adaptations };
}
