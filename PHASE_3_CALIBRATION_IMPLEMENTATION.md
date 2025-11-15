# Phase 3: AI Confidence Calibration - Implementation Summary

## Overview
Phase 3 implements AI confidence calibration to ensure that the AI's reported confidence scores accurately reflect its actual accuracy. This helps identify when the AI is overconfident or underconfident in its evaluations.

## Architecture

### 1. Database Schema
The calibration system uses the existing `ai_confidence_calibration` table:

```sql
CREATE TABLE ai_confidence_calibration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  reported_confidence_range NUMRANGE NOT NULL,
  actual_accuracy NUMERIC NOT NULL,
  sample_size INTEGER DEFAULT 0,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(subject, reported_confidence_range)
);
```

**Key Fields:**
- `subject`: The subject being evaluated (Math, Physics, UPSC Polity, etc.)
- `reported_confidence_range`: Confidence bucket (e.g., [0.7, 0.8))
- `actual_accuracy`: Real accuracy percentage for that confidence range
- `sample_size`: Number of expert reviews in this bucket
- `last_updated`: Timestamp of last calibration run

### 2. Edge Function: calibrate-ai-confidence

**Location:** `supabase/functions/calibrate-ai-confidence/index.ts`

**Purpose:** Analyzes expert reviews to build calibration curves

**Process:**
1. Fetches all reviewed answers from `verification_review_queue`
2. Retrieves corresponding AI confidence scores from `answer_verifications`
3. Groups data by subject and confidence ranges (buckets of 10%)
4. Calculates actual accuracy for each bucket
5. Identifies calibration gaps (difference between reported confidence and actual accuracy)
6. Upserts results into `ai_confidence_calibration` table
7. Logs metrics to `algorithm_metrics` table

**Request:**
```typescript
POST /functions/v1/calibrate-ai-confidence
Authorization: Bearer <user-token>
```

**Response:**
```json
{
  "success": true,
  "message": "Calibrated 12 confidence ranges",
  "calibrations": [
    {
      "subject": "UPSC Polity",
      "confidence_range": [0.7, 0.8],
      "reported_confidence": 75,
      "actual_accuracy": 72.5,
      "sample_size": 40,
      "calibration_gap": 2.5
    }
  ],
  "total_samples": 150
}
```

### 3. UI Component: ConfidenceCalibrationDashboard

**Location:** `src/components/dashboard/ConfidenceCalibrationDashboard.tsx`

**Features:**

#### A. Overall Calibration Metrics
- **Calibration Status**: Shows if AI is "Well Calibrated" (gap < 10%) or "Needs Adjustment"
- **Avg Calibration Gap**: Average deviation between reported confidence and actual accuracy
- **Calibration Points**: Total number of confidence buckets analyzed

#### B. Calibration Curve Visualization
- Line chart showing reported confidence vs actual accuracy
- Reference line for perfect calibration (where reported = actual)
- Visual identification of overconfident/underconfident regions

#### C. Subject Filtering
- Filter calibration data by subject
- View overall calibration or subject-specific performance

#### D. Detailed Calibration Analysis
- Breakdown of each confidence bucket
- Shows:
  - Confidence range
  - Reported confidence midpoint
  - Actual accuracy
  - Calibration gap
  - Sample size
  - Calibration quality score

#### E. Run Calibration Button
- Manually trigger calibration analysis
- Refreshes data from latest expert reviews
- Shows progress during calibration

### 4. Integration Points

**With Expert Review System:**
- Uses expert reviews from `ai_evaluation_review_queue`
- Links to original AI evaluations via `evaluation_id`
- Requires minimum 5 samples per confidence bucket for statistical validity

**With Validation Metrics:**
- Calibration data can be displayed alongside validation metrics
- Helps contextualize AI agreement rates
- Identifies systematic confidence biases

## Usage Guide

### For Administrators

1. **Run Calibration:**
   ```typescript
   // Navigate to Confidence Calibration Dashboard
   // Click "Run Calibration" button
   // Wait for analysis to complete
   ```

2. **Interpret Results:**
   - **Calibration Gap > +10%**: AI is overconfident (reports higher than actual)
   - **Calibration Gap < -10%**: AI is underconfident (reports lower than actual)
   - **Gap between -10% to +10%**: Well calibrated
   - **Sample Size < 20**: Insufficient data for reliable calibration

3. **Take Action:**
   - **Overconfident AI**: Increase sampling rate for high-confidence evaluations
   - **Underconfident AI**: Consider auto-accepting more high-confidence evaluations
   - **Well Calibrated**: Monitor and maintain current performance

### For Developers

**Query Calibration Data:**
```typescript
const { data } = await supabase
  .from('ai_confidence_calibration')
  .select('*')
  .eq('subject', 'UPSC Polity');
```

**Trigger Calibration:**
```typescript
const { data, error } = await supabase.functions.invoke('calibrate-ai-confidence');
```

**Adjust Confidence Thresholds:**
Based on calibration gaps, you can adjust sampling logic:
```typescript
// Example: If AI is overconfident at 80-90% confidence
// Increase sampling rate for that range
if (confidence >= 0.8 && confidence < 0.9) {
  samplingProbability = 0.3; // Increased from 0.1
}
```

## Calibration Metrics

### Key Performance Indicators

1. **Overall Calibration Gap**
   - Target: < 10%
   - Excellent: < 5%
   - Poor: > 15%

2. **Confidence Range Coverage**
   - Target: At least 5 buckets per subject
   - Minimum sample size: 20 per bucket

3. **Calibration Trend**
   - Monitor over time to ensure improvement
   - Should converge toward 0% gap as more data collected

### Interpreting the Calibration Curve

**Perfect Calibration:**
- Points lie on or near the diagonal reference line
- Reported confidence matches actual accuracy

**Overconfidence:**
- Points below the diagonal line
- AI reports higher confidence than warranted
- Common in early stages or with insufficient training data

**Underconfidence:**
- Points above the diagonal line
- AI is more accurate than it reports
- May indicate conservative calibration

**Poor Calibration:**
- Scattered points far from diagonal
- Inconsistent confidence reporting
- Indicates need for prompt tuning or more training

## Benefits

1. **Trust in AI Evaluations:**
   - Users can trust confidence scores as accurate reliability indicators
   - Enables intelligent filtering (e.g., auto-accept >90% confidence when well-calibrated)

2. **Resource Optimization:**
   - Focus expert reviews on truly uncertain evaluations
   - Reduce unnecessary reviews of well-calibrated high-confidence evaluations

3. **Continuous Improvement:**
   - Identify systematic biases in AI confidence
   - Guide prompt engineering and model improvements
   - Track calibration improvement over time

4. **Quality Assurance:**
   - Early warning system for AI performance degradation
   - Detect when confidence scores become unreliable
   - Maintain high-quality automated evaluations

## Next Steps

### Phase 4: Automated Confidence Adjustment
1. **Dynamic Threshold Adjustment:**
   - Automatically adjust confidence thresholds based on calibration
   - Increase/decrease sampling rates per confidence bucket

2. **Real-time Calibration:**
   - Update calibration curves in real-time as new reviews come in
   - Implement sliding window calibration (last 30/60/90 days)

3. **Subject-Specific Calibration:**
   - Fine-tune confidence interpretation per subject
   - Account for varying difficulty across subjects

4. **Prompt Optimization:**
   - Use calibration data to improve AI prompts
   - Reduce systematic overconfidence/underconfidence

### Phase 5: Predictive Confidence
1. **Confidence Prediction Models:**
   - Predict calibration gap for new evaluations
   - Adjust reported confidence in real-time

2. **Uncertainty Quantification:**
   - Add uncertainty bands to confidence scores
   - Provide confidence intervals, not just point estimates

3. **Multi-factor Calibration:**
   - Calibrate based on subject, difficulty, and question type
   - Build comprehensive calibration matrices

## Technical Notes

### Minimum Sample Requirements
- **Per bucket:** At least 5 expert reviews (function enforces this)
- **Per subject:** Recommended 50+ total reviews for stable calibration
- **Overall:** 200+ reviews across all subjects for system-wide insights

### Calibration Frequency
- **Initial:** Run after every 20 new expert reviews
- **Mature system:** Weekly or bi-weekly runs
- **On-demand:** Before major releases or after prompt changes

### Performance Considerations
- Calibration function processes all historical reviews
- Consider adding date filters for very large datasets
- Use materialized views for frequent calibration queries

## Summary

Phase 3 delivers a comprehensive confidence calibration system that:
- ✅ Analyzes AI confidence accuracy across subjects and confidence ranges
- ✅ Visualizes calibration curves and identifies systematic biases
- ✅ Provides actionable insights for improving AI reliability
- ✅ Enables intelligent automation of evaluation workflows
- ✅ Maintains trust in AI-driven quality assurance

The calibration system is now operational and ready to improve the accuracy and trustworthiness of AI evaluations across the platform.
