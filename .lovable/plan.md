

# Make AI Tutors More Conversational and Study-Focused

## What This Changes

Currently, the tutors operate in a "lesson delivery" mode -- they teach a topic in one big response, then ask if there are doubts. This plan makes them feel like a natural **back-and-forth study conversation** while keeping all existing logic (mastery tests, DNA tracking, auto-continuation, doubt checks, etc.) intact.

## Key Principles

- **No existing logic removed** -- mastery tests, DNA tracking, session auto-save, comprehension checks, reteaching flow all stay exactly as they are
- **Study-only enforcement** -- a new shared prompt module ensures tutors refuse off-topic conversation
- **No fake answers** -- tutors continue to use verified data, textbook context, and reference materials as before
- **Changes are in the system prompts only** -- the edge function structure, API calls, and response handling stay the same

---

## What Will Change

### 1. New Shared Module: Conversational Guardrails

Create `supabase/functions/_shared/conversationalGuardrails.ts` containing:

- **Study-only filter prompt**: Clear instructions for the AI to detect and reject non-study conversations (personal questions, general chat, jokes, entertainment, politics, etc.)
- **Polite deflection templates**: Friendly responses that redirect back to the subject ("I'd love to chat, but let's focus on your studies! What topic shall we work on?")
- **Conversational tone instructions**: Guidelines to make responses feel like a friendly mentor chat rather than a textbook -- use shorter paragraphs, ask follow-up questions, react to what the student said before teaching

### 2. Update Tutor System Prompts (Edge Functions)

For each tutor edge function (tutor-math, tutor-physics, tutor-chemistry, tutor-biology, tutor-english, tutor-hindi, tutor-science, tutor-economics, tutor-history, tutor-geography, tutor-social-science, tutor-computer-science, tutor-accountancy, tutor-business-studies, tutor-environmental-studies, tutor-general-knowledge, tutor-cat, tutor-cfa, tutor-cma, tutor-company-secretary, tutor-anatomy, tutor-pharmacology, tutor-data-structures, tutor-operating-systems, tutor-taxation, tutor-financial-accounting, tutor-art-concepts, tutor-jee-math, tutor-neet-biology, and all UPSC/MPSC tutors):

**Add to system prompts:**
- Import and append the conversational guardrails
- Add a "Conversational Style" section that tells the tutor to:
  - Respond naturally to what the student said (acknowledge their words before teaching)
  - Use shorter, digestible chunks instead of walls of text (for follow-up messages, not initial teaching)
  - Ask clarifying questions when the student's doubt is vague
  - Show personality (use the tutor's persona name naturally)
  - React empathetically to student frustration or confusion

**Add strict off-topic boundary:**
- If the student asks anything unrelated to the subject, respond with a polite one-liner redirecting them back to study
- Categories to block: personal life, entertainment, general chat, politics, other unrelated topics
- Exception: motivational/exam-stress conversations are allowed as they relate to studying

### 3. Update TutorChat Component (Frontend)

Minor UI enhancements to support conversational feel:

- Add suggested conversation starters (beyond the existing 2 quick replies) such as: "I'm stuck on homework", "Explain this differently", "Give me a practice problem", "How is this useful in real life?"
- These are study-focused quick actions that encourage engagement

---

## What Will NOT Change

- The `sendMessage` function logic in TutorChat.tsx
- Mastery test flow (generation, comprehension checks, reteaching)
- Session management (auto-save, continuation at 180 messages)
- DNA tracking and learning profile updates
- Voice recording/transcription flow
- Rate limiting and error handling
- Auto-teaching trigger on new topics
- The `[[LESSON_COMPLETE]]` and `[TRIGGER_MASTERY_TEST]` marker system
- Backend doubt check appending logic
- Language enforcement

---

## Technical Details

### File: `supabase/functions/_shared/conversationalGuardrails.ts` (NEW)

Exports two functions:
- `getConversationalStyle(tutorName: string, subject: string): string` -- returns prompt text for conversational tone
- `getStudyBoundaryPrompt(subject: string): string` -- returns prompt text for off-topic rejection

### Tutor Edge Function Updates (Pattern)

For each tutor, the change is minimal -- import the new module and append its output to the existing system prompt:

```text
// Added to system prompt string:
${getConversationalStyle(tutorName, subject)}
${getStudyBoundaryPrompt(subject)}
```

This is appended AFTER all existing prompt content, so it does not interfere with teaching methodology, Socratic protocol, or any markers.

### TutorChat.tsx Quick Replies Update

Expand the `QUICK_REPLIES` array from 2 to 5 study-focused options:
- "Explain again" (existing)
- "Show example" (existing)
- "Give me a practice problem"
- "How is this useful in real life?"
- "I'm stuck, help me"

### Estimated Scope

- 1 new shared file
- ~35 tutor edge functions updated (adding 2 import lines + 2 prompt lines each)
- 1 frontend file updated (TutorChat.tsx quick replies)
- All existing tests and flows remain unaffected

