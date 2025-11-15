# Phase 2: Quality Assurance System - Implementation Complete

## Overview
Phase 2 establishes a comprehensive quality assurance system with human-in-the-loop validation, fact-checking integration, and continuous accuracy monitoring for the UPSC/MPSC platform.

## What Was Implemented

### 1. Database Infrastructure ✅

#### Expert Profiles Table
- Tracks UPSC experts who review AI evaluations
- Fields: specialization, qualification, years of experience, verification status
- Performance tracking: total reviews completed, accuracy rating

#### AI Evaluation Review Queue
- Automatically samples 10% of AI evaluations for expert review
- Prioritizes low-confidence evaluations (< 70% confidence) for urgent review
- Tracks: evaluation type, subject, AI score, AI confidence, expert review status
- Expert workflow: assigned → in_review → completed

#### Answer Validation Metrics
- Aggregates validation data by subject, topic, and time period
- Tracks AI accuracy rate vs expert reviews
- Monitors overscoring/underscoring patterns
- Computed metrics: accuracy_rate, avg_score_difference, confidence_accuracy_correlation

#### Tutor Response Fact Check Log
- Records fact-checking results for every tutor response
- Tracks: facts extracted, facts verified, factual errors found
- Performance metrics: fact_check_duration_ms, verification_confidence

#### AI Prompt Adjustments
- Logs proposed improvements to tutor prompts
- Tracks: problem description, solution implemented, accuracy improvement
- Approval workflow: pending → approved/rejected → applied

### 2. Edge Functions ✅

#### `tutor-upsc-polity-verified`
- Enhanced version of Polity tutor with fact-checking protocol
- Explicit fact verification instructions in system prompt
- Marks confidence levels: [VERIFIED] and [UNCERTAIN]
- References known verified facts database
- Uses Lovable AI (Gemini 2.5 Flash) for responses

#### `assign-expert-review`
- Assigns pending reviews to verified experts
- Validates expert specialization matches subject
- Prevents double-assignment
- Updates review status to "in_review"

#### `submit-expert-review`
- Submits expert review with score and feedback
- Updates validation metrics automatically
- Tracks agreement/disagreement with AI
- Records disagreement reasons for prompt adjustments

#### `verify-tutor-facts` (from Phase 1)
- Cross-references tutor responses against fact databases
- Extracts Articles, Amendments, case law, historical events
- Queries constitutional_facts, historical_facts, case_law_database
- Returns verification confidence score

### 3. UI Components ✅

#### Expert Review Dashboard (`ExpertReviewDashboard.tsx`)
- Review queue with priority sorting
- Side-by-side comparison of AI vs student answer
- Expert review form with score, feedback, agreement tracking
- Real-time review submission and metrics update

#### Validation Metrics Dashboard (`ValidationMetricsDashboard.tsx`)
- Overall accuracy statistics across all subjects
- Subject-wise breakdown of AI performance
- Overscoring/underscoring analysis
- Historical trends by time period
- Visual progress indicators for accuracy rates

### 4. Automatic Sampling Function ✅
- Database function: `sample_evaluation_for_review()`
- Triggers on new evaluations
- Logic:
  - 10% random sampling for normal confidence (>= 70%)
  - 100% sampling for low confidence (< 70%)
  - Priority assignment: urgent (< 50%), high (50-70%), normal (>= 70%)

## System Architecture

```mermaid
graph TD
    A[Student Submits Answer] --> B[AI Evaluates Answer]
    B --> C{Confidence Score}
    C -->|>= 70%| D[10% Random Sample]
    C -->|< 70%| E[100% Sample]
    D --> F[Review Queue]
    E --> F
    F --> G[Expert Reviews]
    G --> H[Update Validation Metrics]
    H --> I[Calibrate AI Confidence]
    I --> J[Adjust Prompts if Needed]
```

## How It Works

### Expert Review Workflow

1. **Automatic Sampling**
   - Every answer evaluation is assessed
   - Low confidence (<70%) → Priority review
   - Normal confidence → 10% random sample
   - Adds to `ai_evaluation_review_queue`

2. **Expert Assignment**
   - Admin/system calls `assign-expert-review`
   - Validates expert specialization matches subject
   - Updates status to "in_review"
   - Timestamp recorded

3. **Expert Review**
   - Expert opens `ExpertReviewDashboard`
   - Sees question, student answer, AI evaluation side-by-side
   - Provides: expert score, detailed feedback
   - Indicates agreement/disagreement with AI
   - If disagree: explains reason

4. **Metrics Update**
   - `submit-expert-review` function updates metrics
   - Increments review count, agreement count
   - Tracks overscoring/underscoring
   - Calculates running averages
   - Updates expert profile statistics

5. **Continuous Improvement**
   - Accuracy < 70%: Flag for prompt adjustment
   - Systematic errors: Log in `ai_prompt_adjustments`
   - Approved adjustments: Applied to tutor system prompts
   - Re-measure accuracy post-adjustment

### Fact-Checking Integration

1. **Enhanced Tutor Prompts**
   - Updated `tutor-upsc-polity-verified` with verification protocol
   - Explicit instructions to verify constitutional facts
   - Mark confidence: [VERIFIED] vs [UNCERTAIN]
   - Reference authoritative sources

2. **Fact Verification**
   - `verify-tutor-facts` function analyzes responses
   - Extracts Articles, Amendments, case citations, dates
   - Queries fact databases (constitutional_facts, historical_facts, case_law_database, economic_data)
   - Returns verification confidence + issues found

3. **Logging**
   - Every tutor response logged to `tutor_response_fact_check`
   - Tracks: facts extracted, verified, errors found
   - Records factual errors and uncertain facts
   - Performance metrics

## Usage Guidelines

### For Platform Administrators

**Setting Up Expert Reviewers:**
1. Create expert profile in `expert_profiles` table:
```sql
INSERT INTO expert_profiles (user_id, expert_name, specialization, qualification, years_of_experience)
VALUES (
  'user-uuid',
  'Dr. Expert Name',
  ARRAY['Polity', 'History'],
  'PhD in Political Science, Former UPSC Examiner',
  15
);

-- Mark as verified
UPDATE expert_profiles 
SET verification_status = 'verified' 
WHERE id = 'expert-uuid';
```

**Assigning Reviews:**
```typescript
const { data, error } = await supabase.functions.invoke('assign-expert-review', {
  body: {
    review_id: 'review-uuid',
    expert_id: 'expert-uuid'
  }
});
```

**Monitoring Accuracy:**
- Check `ValidationMetricsDashboard` weekly
- Target: >90% accuracy per subject
- If accuracy < 70%: Review prompt adjustments needed

### For Expert Reviewers

**Access Review Dashboard:**
1. Navigate to Expert Review Dashboard
2. See prioritized review queue (urgent → high → normal)
3. Select a review to begin

**Review Process:**
1. Read question and student answer carefully
2. Compare with AI evaluation
3. Assign your expert score (0-100)
4. Provide detailed feedback
5. Indicate agreement/disagreement with AI
6. If disagree: explain why (critical for improvements)
7. Submit review

**Quality Standards:**
- Spend 5-10 minutes per review
- Be specific in feedback
- Cite sources when disagreeing
- Focus on factual accuracy over writing style

### For Developers

**Adding Fact-Checking to Other Tutors:**

1. Update system prompt with verification protocol:
```typescript
const systemPrompt = `You are an expert tutor with deep knowledge of [subject].

**CRITICAL FACT-CHECKING PROTOCOL:**
- Verify ALL factual claims before stating them
- Use exact numbers, dates, names
- Mark confidence: [VERIFIED] for certain facts, [UNCERTAIN] for unclear
- If unsure: "I need to verify this" instead of guessing

**Teaching Style:**
[Rest of prompt...]`;
```

2. Call fact verification (optional, for logging):
```typescript
// After generating response
const { data } = await supabase.functions.invoke('verify-tutor-facts', {
  body: {
    text: aiResponse,
    tutor_type: 'upsc-polity',
    query_type: 'constitutional'
  }
});
```

**Adding Sampling to New Evaluation Types:**

Currently, automatic sampling only works for answer verifications. To add for essays/mock interviews:

1. Create trigger on evaluation table:
```sql
CREATE TRIGGER sample_essay_for_review
  AFTER INSERT ON upsc_essay_practice
  FOR EACH ROW
  EXECUTE FUNCTION sample_evaluation_for_review();
```

2. Update `sample_evaluation_for_review()` function to handle new evaluation type

## Metrics to Monitor

### Weekly KPIs

1. **Overall Accuracy Rate**: Target > 90%
2. **Expert Review Completion**: Target 100% of sampled evaluations
3. **Average Score Difference**: Target < 5 points
4. **Overscoring/Underscoring Ratio**: Should be balanced

### Monthly Analysis

1. **Accuracy Trends**: Improving or declining?
2. **Subject-Wise Performance**: Which subjects need attention?
3. **Confidence Calibration**: High confidence = high accuracy?
4. **Expert Agreement**: >90% agreement rate is good

## Next Steps (Phase 3)

1. **Testing & Calibration**
   - Run comprehensive testing with 100+ expert reviews
   - Calibrate AI confidence scores based on validation data
   - Measure accuracy improvements

2. **Prompt Optimization**
   - Review `ai_prompt_adjustments` for patterns
   - Apply approved adjustments systematically
   - A/B test prompt variations

3. **Expand to All Subjects**
   - Roll out fact-checking to History, Economics, Geography tutors
   - Seed fact databases for all subjects (pending Phase 1 completion)
   - Establish subject-matter experts for each domain

## Files Added/Modified

### Database
- Migration: Phase 2 QA system tables
- Tables: expert_profiles, ai_evaluation_review_queue, answer_validation_metrics, tutor_response_fact_check, ai_prompt_adjustments
- Function: sample_evaluation_for_review()

### Edge Functions
- `tutor-upsc-polity-verified/index.ts` (new)
- `assign-expert-review/index.ts` (new)
- `submit-expert-review/index.ts` (new)

### UI Components
- `ExpertReviewDashboard.tsx` (new)
- `ValidationMetricsDashboard.tsx` (new)

### Configuration
- `supabase/config.toml` (updated with new functions)

## Security Considerations

- Expert profiles: Only authenticated users with verified status
- Review queue: RLS ensures experts only see assigned reviews
- Validation metrics: Public read for transparency
- Fact check logs: Students can view their own logs only

## Known Limitations

1. **Manual Expert Assignment**: Currently requires admin intervention to assign reviews to experts
2. **Single Tutor Fact-Checking**: Only Polity tutor has full fact-checking integration
3. **Limited Fact Database**: Depends on Phase 1 data seeding completion
4. **No Automatic Prompt Adjustment**: Requires manual approval and deployment

## Recommendations

1. **Recruit 2-3 UPSC Experts** for each major subject (Polity, History, Economy)
2. **Target 100 Expert Reviews** in first month to establish baseline
3. **Weekly Metrics Review** to catch accuracy issues early
4. **Automate Expert Assignment** based on specialization and workload
5. **Expand Fact Databases** as Priority (see DATA_SEEDING_GUIDE.md)

---

**Phase 2 Status: ✅ COMPLETE**

The platform now has a robust quality assurance system with expert validation, fact-checking capabilities, and continuous monitoring. Ready to proceed to Phase 3: Testing & Calibration.