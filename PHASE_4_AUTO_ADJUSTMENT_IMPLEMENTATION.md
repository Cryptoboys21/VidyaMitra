# Phase 4: Automated Confidence Adjustment - Implementation Summary

## Overview
Phase 4 implements automated confidence threshold adjustment based on calibration data, enabling the system to dynamically optimize sampling rates and auto-acceptance thresholds as more expert reviews are collected.

## Architecture

### 1. Database Schema

**New Tables:**

#### confidence_thresholds
Stores dynamic confidence threshold configurations per subject:

```sql
CREATE TABLE confidence_thresholds (
  id UUID PRIMARY KEY,
  subject TEXT NOT NULL UNIQUE,
  confidence_min NUMERIC DEFAULT 0.7,
  confidence_max NUMERIC DEFAULT 1.0,
  sampling_rate NUMERIC DEFAULT 0.1,
  auto_accept_threshold NUMERIC DEFAULT 0.95,
  calibration_quality NUMERIC,
  last_adjusted TIMESTAMP,
  created_at TIMESTAMP
);
```

**Key Fields:**
- `sampling_rate`: Percentage of evaluations to sample for expert review (0.1 = 10%)
- `auto_accept_threshold`: Confidence level for automatic acceptance (0.95 = 95%)
- `calibration_quality`: Overall calibration quality score (0-100)
- `last_adjusted`: Timestamp of last adjustment

#### threshold_adjustments
Tracks history of all threshold adjustments:

```sql
CREATE TABLE threshold_adjustments (
  id UUID PRIMARY KEY,
  subject TEXT NOT NULL,
  adjustment_type TEXT NOT NULL,
  previous_value NUMERIC NOT NULL,
  new_value NUMERIC NOT NULL,
  calibration_gap NUMERIC,
  reason TEXT NOT NULL,
  automated BOOLEAN DEFAULT true,
  adjusted_by UUID,
  created_at TIMESTAMP
);
```

**Adjustment Types:**
- `sampling_rate`: Changes to sampling percentage
- `auto_accept_threshold`: Changes to auto-acceptance confidence level
- `confidence_min`: Minimum confidence threshold changes
- `confidence_max`: Maximum confidence threshold changes

#### calibration_windows
Stores sliding window calibration analysis:

```sql
CREATE TABLE calibration_windows (
  id UUID PRIMARY KEY,
  subject TEXT NOT NULL,
  window_type TEXT NOT NULL,
  window_start TIMESTAMP NOT NULL,
  window_end TIMESTAMP NOT NULL,
  reported_confidence_range NUMRANGE NOT NULL,
  actual_accuracy NUMERIC NOT NULL,
  sample_size INTEGER DEFAULT 0,
  calibration_gap NUMERIC,
  created_at TIMESTAMP
);
```

**Window Types:**
- `7_days`: Last 7 days of reviews
- `30_days`: Last 30 days of reviews
- `90_days`: Last 90 days of reviews

### 2. Edge Function: adjust-confidence-thresholds

**Location:** `supabase/functions/adjust-confidence-thresholds/index.ts`

**Purpose:** Automatically adjusts thresholds based on calibration performance

**Adjustment Logic:**

#### Sampling Rate Adjustment
```typescript
// Increase sampling if:
- Calibration gap > 15% AND total samples < 50
- Action: Increase sampling_rate by 1.5x (max 30%)
- Reason: Need more data to improve calibration

// Decrease sampling if:
- Calibration gap < 5% AND total samples > 100
- Action: Decrease sampling_rate by 0.8x (min 5%)
- Reason: Well calibrated, can reduce review burden
```

#### Auto-Accept Threshold Adjustment
```typescript
// Lower threshold (accept more) if:
- High confidence (>90%) actual accuracy >= 95%
- High confidence sample size > 30
- Action: Decrease threshold by 0.02 (min 0.90)
- Reason: AI is very reliable at high confidence

// Raise threshold (accept less) if:
- High confidence actual accuracy < 90%
- Action: Increase threshold by 0.02 (max 0.98)
- Reason: AI needs more scrutiny at high confidence
```

**Request:**
```typescript
POST /functions/v1/adjust-confidence-thresholds
Authorization: Bearer <user-token>
```

**Response:**
```json
{
  "success": true,
  "message": "Adjusted thresholds for 5 subjects",
  "adjustments": [
    {
      "subject": "UPSC Polity",
      "calibration_gap": 7.3,
      "total_samples": 120,
      "adjustments": [
        {
          "type": "sampling_rate",
          "old": 0.15,
          "new": 0.12,
          "reason": "Excellent calibration (7.3%) with sufficient samples (120)"
        }
      ]
    }
  ]
}
```

### 3. Edge Function: calculate-sliding-calibration

**Location:** `supabase/functions/calculate-sliding-calibration/index.ts`

**Purpose:** Calculate calibration metrics over sliding time windows

**Process:**
1. Fetches reviews within specified time window (7, 30, or 90 days)
2. Retrieves corresponding AI evaluations and confidence scores
3. Groups by subject and confidence bucket
4. Calculates accuracy for each bucket within the window
5. Stores results in `calibration_windows` table
6. Enables trend analysis and real-time calibration monitoring

**Request:**
```typescript
POST /functions/v1/calculate-sliding-calibration
Authorization: Bearer <user-token>
Body: { "windowType": "30_days" }
```

**Response:**
```json
{
  "success": true,
  "window_type": "30_days",
  "window_start": "2024-10-15T00:00:00Z",
  "window_end": "2024-11-14T00:00:00Z",
  "windows": [
    {
      "subject": "Math",
      "confidence_range": [0.8, 0.9],
      "actual_accuracy": 83.5,
      "sample_size": 40,
      "calibration_gap": 1.5
    }
  ],
  "total_reviews": 230
}
```

### 4. UI Component: ThresholdManagementDashboard

**Location:** `src/components/dashboard/ThresholdManagementDashboard.tsx`

**Features:**

#### A. Threshold Configuration Cards
- **View Mode:**
  - Display current sampling rate
  - Show auto-accept threshold
  - Show confidence range
  - Display calibration quality status
  - Last adjustment timestamp

- **Edit Mode:**
  - Interactive sliders for sampling rate (5-50%)
  - Interactive slider for auto-accept threshold (85-99%)
  - Real-time preview of values
  - Save/Cancel buttons

#### B. Auto-Adjustment Button
- Triggers automatic threshold optimization
- Shows progress during adjustment
- Displays results after completion
- Refreshes configurations automatically

#### C. Adjustment History
- Displays last 10 adjustments
- Shows:
  - Subject adjusted
  - Adjustment type
  - Previous → New value
  - Calibration gap that triggered adjustment
  - Reason for adjustment
  - Automated vs Manual badge
  - Timestamp

#### D. Status Indicators
- **Optimized**: Calibration quality >= 85%
- **Active**: Functioning but not optimized
- **Quality Score**: Percentage indicating calibration accuracy

## Usage Guide

### For Administrators

**1. Monitor Threshold Status:**
```
Navigate to Validation Metrics Dashboard → Threshold Management
Review calibration quality scores for each subject
Check last adjustment timestamps
```

**2. Run Auto-Adjustment:**
```
Click "Auto-Adjust Thresholds" button
System analyzes calibration data
Automatically optimizes sampling rates and thresholds
Review adjustment summary
```

**3. Manual Adjustment:**
```
Click "Edit Configuration" on any subject card
Adjust sampling rate slider (affects review workload)
Adjust auto-accept threshold (affects automation level)
Click "Save Changes"
```

**4. Review Adjustment History:**
```
Scroll to "Adjustment History" section
Review recent changes and their rationale
Identify trends in threshold evolution
```

### For Developers

**Query Current Thresholds:**
```typescript
const { data } = await supabase
  .from('confidence_thresholds')
  .select('*')
  .eq('subject', 'UPSC Polity')
  .single();

// Use in evaluation logic:
if (aiConfidence >= data.auto_accept_threshold) {
  // Auto-accept evaluation
} else if (Math.random() < data.sampling_rate) {
  // Sample for expert review
}
```

**Trigger Auto-Adjustment:**
```typescript
const { data, error } = await supabase.functions.invoke('adjust-confidence-thresholds');
```

**Calculate Sliding Window:**
```typescript
const { data, error } = await supabase.functions.invoke('calculate-sliding-calibration', {
  body: { windowType: '30_days' }
});
```

**Fetch Adjustment History:**
```typescript
const { data } = await supabase
  .from('threshold_adjustments')
  .select('*')
  .eq('subject', 'Math')
  .order('created_at', { ascending: false })
  .limit(20);
```

## Adjustment Strategies

### 1. Conservative Strategy (Default)
```
Sampling Rate: 10-15%
Auto-Accept: 95%+
Best for: Early stages, high-stakes subjects
```

### 2. Balanced Strategy
```
Sampling Rate: 8-12%
Auto-Accept: 92-94%
Best for: Well-calibrated subjects with sufficient data
```

### 3. Aggressive Strategy
```
Sampling Rate: 5-8%
Auto-Accept: 90-92%
Best for: Highly calibrated subjects with extensive validation
```

### Strategy Selection Criteria:
- **Sample Size:** More samples → Can be more aggressive
- **Calibration Gap:** Smaller gap → Can be more aggressive
- **Subject Importance:** Higher stakes → More conservative
- **Expert Availability:** Limited experts → More conservative

## Benefits

### 1. Adaptive Quality Control
- System learns from expert reviews
- Automatically optimizes sampling based on performance
- Reduces unnecessary reviews while maintaining quality

### 2. Resource Optimization
- Focuses expert time on truly uncertain evaluations
- Reduces review workload as calibration improves
- Maintains quality with fewer resources

### 3. Continuous Improvement
- Real-time adjustment based on latest data
- Tracks performance trends over time
- Identifies subjects needing attention

### 4. Transparency
- Complete audit trail of all adjustments
- Clear rationale for each change
- Historical performance tracking

### 5. Flexibility
- Manual override capability
- Subject-specific configurations
- Multiple adjustment strategies

## Performance Metrics

### Key Indicators:

**Calibration Quality Score:**
- Excellent: >= 95 (Well calibrated, minimal gap)
- Good: 85-94 (Acceptable calibration)
- Needs Work: < 85 (Significant calibration gap)

**Sampling Efficiency:**
- Target: 5-15% of evaluations sampled
- Measure: Reviews per subject per week
- Goal: Minimize while maintaining quality

**Auto-Accept Rate:**
- High Calibration: 40-60% auto-accepted
- Medium Calibration: 20-40% auto-accepted
- Low Calibration: < 20% auto-accepted

**Adjustment Frequency:**
- Initial Phase: Weekly adjustments
- Mature System: Bi-weekly or monthly
- Stable System: Quarterly review

## Best Practices

### 1. Start Conservative
```
Initial Configuration:
- Sampling Rate: 15%
- Auto-Accept: 95%
- Let system collect 100+ samples
- Then run first auto-adjustment
```

### 2. Monitor Trends
```
Weekly Review:
- Check calibration quality trends
- Review adjustment history
- Identify problematic subjects
- Compare sliding windows (7d vs 30d)
```

### 3. Balance Automation vs Control
```
- Allow automated adjustments for well-performing subjects
- Manual review for high-stakes or new subjects
- Set boundaries (min/max sampling rates)
- Regular expert validation of auto-accepted evaluations
```

### 4. Subject-Specific Tuning
```
UPSC Subjects:
- Higher sampling (15%) due to factual nature
- Conservative auto-accept (92%)

Math/Science:
- Lower sampling (10%) once calibrated
- Can be more aggressive (95%) when objective
```

## Troubleshooting

### Issue: Sampling Rate Too High
**Symptoms:** Excessive expert workload
**Solution:** Run auto-adjustment or manually decrease
**Check:** Calibration quality score should be improving

### Issue: Low Auto-Accept Rate
**Symptoms:** Most evaluations still require review
**Solution:** Check if high-confidence accuracy is good
**Action:** May need to lower auto-accept threshold

### Issue: Calibration Not Improving
**Symptoms:** Gap remains > 15% after 100+ samples
**Solution:** Review AI prompts, increase sampling temporarily
**Action:** May need prompt optimization (Phase 4.5)

### Issue: Frequent Adjustments
**Symptoms:** Thresholds changing too often
**Solution:** Increase minimum sample requirements
**Action:** Adjust auto-adjustment logic thresholds

## Integration with Existing Systems

### With Validation Metrics:
- Calibration quality feeds validation dashboard
- Adjustment history visible in metrics
- Threshold changes tracked as metrics

### With Expert Review Queue:
- Sampling rate determines queue size
- Auto-accept threshold reduces queue entries
- Priority system considers calibration quality

### With AI Evaluations:
- Confidence scores compared against thresholds
- Auto-accept logic uses current thresholds
- Sampling decisions based on rates

## Next Steps

### Phase 5: Prompt Optimization
1. **Confidence-Based Prompt Tuning:**
   - Adjust prompts for overconfident ranges
   - Reduce verbosity for high-confidence responses
   - Add emphasis for uncertain cases

2. **Subject-Specific Prompt Libraries:**
   - Maintain separate prompts per subject
   - Version control for prompt changes
   - A/B testing for prompt improvements

3. **Automated Prompt Suggestions:**
   - AI analyzes systematic errors
   - Suggests prompt modifications
   - Tracks improvement after changes

## Summary

Phase 4 delivers a comprehensive automated threshold adjustment system that:
- ✅ Dynamically optimizes sampling rates based on calibration
- ✅ Adjusts auto-acceptance thresholds intelligently
- ✅ Provides sliding window calibration analysis
- ✅ Maintains complete audit trail of adjustments
- ✅ Enables manual override and subject-specific tuning
- ✅ Reduces expert workload while maintaining quality
- ✅ Continuously improves system performance

The system is now self-optimizing and ready to scale efficiently with growing data volumes.
