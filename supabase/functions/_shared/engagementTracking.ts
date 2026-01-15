// ============= ENGAGEMENT TRACKING SYSTEM =============
// Monitors student engagement and adapts teaching dynamically
// Used alongside Socratic Teaching Protocol for adaptive learning

import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

export interface EngagementMetrics {
  responseLength: number;        // Words in student response
  responseTimeMs: number;        // Time to respond
  questionTypeSuccess: {         // Success rate by question type
    conceptual: number;
    predictive: number;
    comparative: number;
    application: number;
    socratic_trap: number;
  };
  consecutiveCorrect: number;    // Current streak
  consecutiveWrong: number;      // Current struggle streak
  sessionDurationMinutes: number;
  exchangeCount: number;         // Total back-and-forth
  engagementScore: number;       // 0-100 calculated score
  boredomRisk: 'low' | 'medium' | 'high';
  frustrationRisk: 'low' | 'medium' | 'high';
}

export interface AdaptiveAction {
  type: 'increase_difficulty' | 'decrease_difficulty' | 'encourage' | 'take_break' | 'change_approach' | 'add_humor' | 'celebrate';
  message: string;
  priority: 'low' | 'medium' | 'high';
}

// Default metrics for new session
export const getDefaultMetrics = (): EngagementMetrics => ({
  responseLength: 0,
  responseTimeMs: 0,
  questionTypeSuccess: {
    conceptual: 0,
    predictive: 0,
    comparative: 0,
    application: 0,
    socratic_trap: 0
  },
  consecutiveCorrect: 0,
  consecutiveWrong: 0,
  sessionDurationMinutes: 0,
  exchangeCount: 0,
  engagementScore: 70,
  boredomRisk: 'low',
  frustrationRisk: 'low'
});

// Calculate engagement score from various signals
export const calculateEngagementScore = (metrics: Partial<EngagementMetrics>): number => {
  let score = 70; // Start neutral
  
  // Response length signals (longer = more engaged, usually)
  if (metrics.responseLength) {
    if (metrics.responseLength > 50) score += 10; // Detailed response
    else if (metrics.responseLength > 20) score += 5; // Normal response
    else if (metrics.responseLength < 5) score -= 10; // Very short (disengaged)
    else if (metrics.responseLength < 10) score -= 5; // Short response
  }
  
  // Consecutive correct answers
  if (metrics.consecutiveCorrect) {
    if (metrics.consecutiveCorrect >= 3) score += 15; // On a roll!
    else if (metrics.consecutiveCorrect >= 2) score += 10;
    else if (metrics.consecutiveCorrect >= 1) score += 5;
  }
  
  // Consecutive wrong answers (frustration indicator)
  if (metrics.consecutiveWrong) {
    if (metrics.consecutiveWrong >= 3) score -= 20; // Getting frustrated
    else if (metrics.consecutiveWrong >= 2) score -= 10;
    else if (metrics.consecutiveWrong >= 1) score -= 5;
  }
  
  // Session duration (long sessions might indicate fatigue)
  if (metrics.sessionDurationMinutes) {
    if (metrics.sessionDurationMinutes > 45) score -= 15; // Likely tired
    else if (metrics.sessionDurationMinutes > 30) score -= 5;
    else if (metrics.sessionDurationMinutes > 10) score += 5; // Good session
  }
  
  // Cap between 0 and 100
  return Math.max(0, Math.min(100, score));
};

// Assess boredom risk based on patterns
export const assessBoredomRisk = (metrics: Partial<EngagementMetrics>): 'low' | 'medium' | 'high' => {
  let boredomIndicators = 0;
  
  // Short responses indicate low interest
  if (metrics.responseLength && metrics.responseLength < 10) boredomIndicators++;
  
  // Very fast responses might mean not thinking deeply
  if (metrics.responseTimeMs && metrics.responseTimeMs < 2000) boredomIndicators++;
  
  // High consecutive correct but short answers = bored of easy content
  if (metrics.consecutiveCorrect && metrics.consecutiveCorrect >= 4 && 
      metrics.responseLength && metrics.responseLength < 15) {
    boredomIndicators += 2;
  }
  
  // Long session with declining engagement
  if (metrics.sessionDurationMinutes && metrics.sessionDurationMinutes > 25 &&
      metrics.engagementScore && metrics.engagementScore < 50) {
    boredomIndicators += 2;
  }
  
  if (boredomIndicators >= 3) return 'high';
  if (boredomIndicators >= 2) return 'medium';
  return 'low';
};

// Assess frustration risk
export const assessFrustrationRisk = (metrics: Partial<EngagementMetrics>): 'low' | 'medium' | 'high' => {
  let frustrationIndicators = 0;
  
  // Multiple wrong answers in a row
  if (metrics.consecutiveWrong && metrics.consecutiveWrong >= 2) frustrationIndicators++;
  if (metrics.consecutiveWrong && metrics.consecutiveWrong >= 3) frustrationIndicators++;
  
  // Very short responses after struggling
  if (metrics.consecutiveWrong && metrics.consecutiveWrong >= 1 &&
      metrics.responseLength && metrics.responseLength < 5) {
    frustrationIndicators++;
  }
  
  // Long response times might indicate confusion
  if (metrics.responseTimeMs && metrics.responseTimeMs > 120000) frustrationIndicators++;
  
  if (frustrationIndicators >= 3) return 'high';
  if (frustrationIndicators >= 2) return 'medium';
  return 'low';
};

// Get adaptive actions based on current state
export const getAdaptiveActions = (metrics: EngagementMetrics): AdaptiveAction[] => {
  const actions: AdaptiveAction[] = [];
  
  // Handle boredom
  if (metrics.boredomRisk === 'high') {
    actions.push({
      type: 'increase_difficulty',
      message: "Let's try something more challenging! You're clearly ready for it 🎯",
      priority: 'high'
    });
    actions.push({
      type: 'add_humor',
      message: "Here's a tricky one - let's see if you can crack it! 😏",
      priority: 'medium'
    });
  }
  
  // Handle frustration
  if (metrics.frustrationRisk === 'high') {
    actions.push({
      type: 'decrease_difficulty',
      message: "Let's take a step back and try a simpler approach...",
      priority: 'high'
    });
    actions.push({
      type: 'encourage',
      message: "Hey, this is tricky stuff! You're doing better than you think 💪",
      priority: 'high'
    });
  }
  
  // Handle streaks
  if (metrics.consecutiveCorrect >= 3) {
    actions.push({
      type: 'celebrate',
      message: `🔥 ${metrics.consecutiveCorrect} in a row! You're on fire!`,
      priority: 'medium'
    });
  }
  
  // Handle fatigue from long sessions
  if (metrics.sessionDurationMinutes > 30) {
    actions.push({
      type: 'take_break',
      message: "We've been at it for a while! Quick stretch break? 😊",
      priority: 'low'
    });
  }
  
  // Handle engagement dips
  if (metrics.engagementScore < 40) {
    actions.push({
      type: 'change_approach',
      message: "Let me try explaining this differently...",
      priority: 'high'
    });
  }
  
  return actions;
};

// Generate adaptive prompt additions based on metrics
export const getAdaptivePromptAdditions = (metrics: EngagementMetrics): string => {
  let additions = `
# 📊 CURRENT STUDENT STATE

## Engagement Metrics:
- Engagement Score: ${metrics.engagementScore}/100
- Boredom Risk: ${metrics.boredomRisk}
- Frustration Risk: ${metrics.frustrationRisk}
- Streak: ${metrics.consecutiveCorrect} correct / ${metrics.consecutiveWrong} wrong
- Session Time: ${metrics.sessionDurationMinutes} minutes
`;

  // Add specific instructions based on state
  if (metrics.boredomRisk === 'high') {
    additions += `
## ⚠️ BOREDOM DETECTED - ADAPT NOW
- Increase difficulty immediately
- Add a challenging "brain teaser" element
- Use more engaging, playful language
- Ask a "socratic trap" question to challenge assumptions
`;
  }
  
  if (metrics.frustrationRisk === 'high') {
    additions += `
## ⚠️ FRUSTRATION DETECTED - SUPPORT MODE
- Simplify the current question
- Give more hints and scaffolding
- Use extra encouragement
- Say "Let's slow down - this is tricky stuff!"
- Avoid complex follow-ups until they succeed
`;
  }
  
  if (metrics.consecutiveCorrect >= 3) {
    additions += `
## 🔥 STUDENT ON A STREAK!
- Acknowledge their streak: "${metrics.consecutiveCorrect} in a row!"
- Consider offering challenge mode
- Keep the momentum with progressive difficulty
`;
  }
  
  if (metrics.sessionDurationMinutes > 25) {
    additions += `
## ⏰ LONG SESSION
- Consider suggesting a mini-break
- Keep explanations shorter
- Focus on key points only
`;
  }
  
  return additions;
};

// Store engagement metrics in database
export const storeEngagementMetrics = async (
  supabase: SupabaseClient,
  sessionId: string,
  studentId: string,
  metrics: EngagementMetrics
): Promise<void> => {
  try {
    // Update teaching session with engagement data
    await supabase
      .from('teaching_sessions')
      .update({
        engagement_score: metrics.engagementScore,
        engagement_metrics: metrics as any
      })
      .eq('id', sessionId);
    
    console.log(`[EngagementTracking] Stored metrics for session ${sessionId}: score=${metrics.engagementScore}`);
  } catch (error) {
    console.error('[EngagementTracking] Failed to store metrics:', error);
  }
};

// Update metrics based on new interaction
export const updateMetricsFromInteraction = (
  currentMetrics: EngagementMetrics,
  responseText: string,
  isCorrect: boolean,
  responseTimeMs: number
): EngagementMetrics => {
  const newMetrics: EngagementMetrics = {
    ...currentMetrics,
    responseLength: responseText.split(/\s+/).length,
    responseTimeMs: responseTimeMs,
    exchangeCount: currentMetrics.exchangeCount + 1,
    consecutiveCorrect: isCorrect ? currentMetrics.consecutiveCorrect + 1 : 0,
    consecutiveWrong: isCorrect ? 0 : currentMetrics.consecutiveWrong + 1
  };
  
  // Recalculate derived fields
  newMetrics.engagementScore = calculateEngagementScore(newMetrics);
  newMetrics.boredomRisk = assessBoredomRisk(newMetrics);
  newMetrics.frustrationRisk = assessFrustrationRisk(newMetrics);
  
  return newMetrics;
};
