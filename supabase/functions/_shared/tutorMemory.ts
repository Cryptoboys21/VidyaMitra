// Tutor Memory System - Fetches and formats student learning history for personalized tutoring

export interface TutorMemory {
  previousTopics: string[];
  masteredConcepts: string[];
  strugglingConcepts: string[];
  recentSessions: {
    topic: string;
    date: string;
    understandingLevel: number;
    conceptsCovered: string[];
  }[];
  learningProfile: {
    pace: string;
    difficultyLevel: number;
    preferredExplanationStyle: string;
  };
  lastInteraction: {
    topic: string;
    date: string;
    keyTakeaway: string;
  } | null;
}

export async function getTutorMemory(
  supabase: any,
  studentId: string,
  subject: string,
  tutorType: string
): Promise<TutorMemory> {
  console.log('Fetching tutor memory for:', { studentId, subject, tutorType });
  
  // Fetch recent teaching sessions for this student and subject
  const { data: sessions, error: sessionsError } = await supabase
    .from('teaching_sessions')
    .select('topic, concepts_covered, student_understanding_level, started_at, messages')
    .eq('student_id', studentId)
    .eq('subject', subject)
    .order('started_at', { ascending: false })
    .limit(10);

  if (sessionsError) {
    console.error('Error fetching sessions:', sessionsError);
  }

  // Fetch learning profile - Note: preferred_explanation_style may not exist in all schemas
  const { data: profile, error: profileError } = await supabase
    .from('student_learning_profiles')
    .select('learning_pace, current_difficulty_level, mastered_concepts, weak_concepts')
    .eq('student_id', studentId)
    .single();

  if (profileError && profileError.code !== 'PGRST116') {
    console.error('Error fetching learning profile:', profileError);
  }

  // Fetch topic mastery data
  const { data: mastery, error: masteryError } = await supabase
    .from('topic_mastery')
    .select('topic, mastery_status, mastery_score')
    .eq('student_id', studentId)
    .eq('subject', subject);

  if (masteryError) {
    console.error('Error fetching mastery:', masteryError);
  }

  // Process mastered and struggling topics
  const masteredConcepts: string[] = [];
  const strugglingConcepts: string[] = [];

  if (mastery) {
    for (const item of mastery) {
      if (item.mastery_status === 'mastered' || (item.mastery_score && item.mastery_score >= 70)) {
        masteredConcepts.push(item.topic);
      } else if (item.mastery_status === 'failed' || (item.mastery_score && item.mastery_score < 50)) {
        strugglingConcepts.push(item.topic);
      }
    }
  }

  // Add weak concepts from learning profile
  if (profile?.weak_concepts) {
    const weakFromProfile = profile.weak_concepts
      .filter((w: any) => w.subject === subject)
      .map((w: any) => w.topic);
    strugglingConcepts.push(...weakFromProfile.filter((t: string) => !strugglingConcepts.includes(t)));
  }

  // Process recent sessions
  const previousTopics: string[] = [...new Set(sessions?.map((s: any) => s.topic).filter(Boolean) || [])] as string[];
  
  const recentSessions = (sessions || []).slice(0, 5).map((s: any) => ({
    topic: s.topic || 'General',
    date: s.started_at,
    understandingLevel: s.student_understanding_level || 3,
    conceptsCovered: s.concepts_covered || []
  }));

  // Get last interaction summary
  let lastInteraction = null;
  if (sessions && sessions.length > 0 && sessions[0].messages) {
    const lastSession = sessions[0];
    const messages = Array.isArray(lastSession.messages) ? lastSession.messages : [];
    const lastAssistantMsg = [...messages].reverse().find((m: any) => m.role === 'assistant');
    
    if (lastAssistantMsg) {
      // Extract key takeaway from last message (first sentence or key point)
      const content = lastAssistantMsg.content || '';
      const firstSentence = content.split(/[.!?]/)[0]?.trim().slice(0, 150) || '';
      
      lastInteraction = {
        topic: lastSession.topic || 'General',
        date: lastSession.started_at,
        keyTakeaway: firstSentence
      };
    }
  }

  return {
    previousTopics,
    masteredConcepts,
    strugglingConcepts,
    recentSessions,
    learningProfile: {
      pace: profile?.learning_pace || 'moderate',
      difficultyLevel: profile?.current_difficulty_level || 0.5,
      preferredExplanationStyle: 'detailed' // Default value - column may not exist in all schemas
    },
    lastInteraction
  };
}

export function formatMemoryContext(memory: TutorMemory): string {
  const sections: string[] = [];

  // Add learning profile context
  sections.push(`## 🧠 STUDENT LEARNING PROFILE
- **Learning Pace**: ${memory.learningProfile.pace}
- **Current Difficulty Level**: ${Math.round(memory.learningProfile.difficultyLevel * 100)}%
- **Explanation Style Preference**: ${memory.learningProfile.preferredExplanationStyle}`);

  // Add previous interaction context
  if (memory.lastInteraction) {
    const timeAgo = getTimeAgo(memory.lastInteraction.date);
    sections.push(`## 📅 LAST INTERACTION (${timeAgo})
- **Topic**: ${memory.lastInteraction.topic}
- **Key Takeaway**: "${memory.lastInteraction.keyTakeaway}..."
- **ACTION**: Reference this if continuing the same topic!`);
  }

  // Add mastered concepts
  if (memory.masteredConcepts.length > 0) {
    sections.push(`## ✅ TOPICS THIS STUDENT HAS MASTERED
${memory.masteredConcepts.slice(0, 8).map(c => `- ${c}`).join('\n')}
**ACTION**: You can reference these as building blocks when teaching new concepts.`);
  }

  // Add struggling concepts
  if (memory.strugglingConcepts.length > 0) {
    sections.push(`## ⚠️ TOPICS THIS STUDENT STRUGGLES WITH
${memory.strugglingConcepts.slice(0, 5).map(c => `- ${c}`).join('\n')}
**ACTION**: If teaching something related, spend extra time on fundamentals and check understanding frequently.`);
  }

  // Add recent session context
  if (memory.recentSessions.length > 0) {
    const sessionList = memory.recentSessions.slice(0, 3).map(s => {
      const timeAgo = getTimeAgo(s.date);
      const level = s.understandingLevel >= 4 ? '👍 Good' : s.understandingLevel <= 2 ? '⚠️ Needs Help' : '📊 Average';
      return `- ${s.topic} (${timeAgo}) - Understanding: ${level}`;
    }).join('\n');
    
    sections.push(`## 📚 RECENT LEARNING HISTORY
${sessionList}`);
  }

  // Add teaching adaptation instructions
  sections.push(`## 🎯 PERSONALIZATION INSTRUCTIONS
Based on this student's history:
${memory.learningProfile.pace === 'slow' ? '- GO SLOWER: Break concepts into smaller steps, use more examples' : ''}
${memory.learningProfile.pace === 'fast' ? '- CAN MOVE FASTER: Student learns quickly, can use advanced examples' : ''}
${memory.learningProfile.difficultyLevel < 0.3 ? '- SIMPLIFY: Keep explanations basic, avoid jargon' : ''}
${memory.learningProfile.difficultyLevel > 0.7 ? '- CAN CHALLENGE: Student handles complex material well' : ''}
${memory.strugglingConcepts.length > 0 ? '- BUILD FOUNDATION: Reinforce fundamentals before advancing' : ''}
- Reference previously mastered topics when explaining new concepts
- Acknowledge their progress when appropriate`);

  return sections.join('\n\n');
}

function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return `${diffMins} minutes ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return `${Math.floor(diffDays / 30)} months ago`;
}
