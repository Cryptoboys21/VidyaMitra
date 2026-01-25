
# Complete Admin Dashboard Real-Time Data Integration Plan

## Executive Summary

After thorough analysis, I found that **most admin dashboard components already query real database tables**. However, there are **critical gaps** where additional real-time metrics should be displayed but are currently missing or showing zeros due to lack of data tracking. This plan addresses those gaps to create a fully functional admin experience.

---

## Current State Analysis

### What's Already Working (Real Database Queries)
| Dashboard | Status | Tables Used |
|-----------|--------|-------------|
| SystemHealthDashboard | ✅ Real | `profiles`, `expert_profiles`, `ai_evaluation_review_queue`, `confidence_thresholds`, `constitutional_facts`, `historical_facts`, `case_law_database`, `economic_data` |
| CalibrationMonitoringDashboard | ✅ Real | `ai_confidence_calibration`, `confidence_thresholds`, `algorithm_metrics` |
| ValidationMetricsDashboard | ✅ Real | `answer_validation_metrics` |
| DataQualityDashboard | ✅ Real | `constitutional_facts`, `historical_facts`, `case_law_database`, `economic_data`, `upsc_question_bank` |
| FeedbackDashboard | ✅ Real | `beta_user_feedback`, `profiles` |
| DNAAnalyticsDashboard | ✅ Real | `student_learning_dna`, `dna_update_events`, `dna_teaching_adaptations` |
| ThresholdManagementDashboard | ✅ Real | `confidence_thresholds`, `threshold_adjustments` |
| AIPromptOptimizationDashboard | ✅ Real | `ai_prompt_adjustments` |
| ExpertManagementDashboard | ✅ Real | `expert_profiles` |

### Current Database Statistics
```text
Students: 16 | Teaching Sessions: 165 | Mastery Tests: 38 | Questions: 218
DNA Profiles: 6 | DNA Events: 398 | Velocity Records: 3
Verified Experts: 0 | Pending Reviews: 0 | Calibration Records: 0
```

---

## Issues Identified

### Issue 1: Missing Platform Activity Metrics in System Health Dashboard
**Problem**: No real-time tracking of:
- Today's active users
- Sessions started today/this week
- Tests completed today
- Questions asked today
- Active learning sessions (currently in progress)
- Subscription and revenue metrics

### Issue 2: No Real-Time Activity Feed
**Problem**: Admin cannot see what's happening on the platform right now. Need a live activity feed showing recent:
- User signups
- Teaching sessions
- Mastery test completions
- EduCoin transactions

### Issue 3: Missing User Engagement Analytics
**Problem**: No metrics for:
- Daily/Weekly/Monthly Active Users (DAU/WAU/MAU)
- User retention rates
- Session duration averages
- Peak usage hours
- Geographic distribution

### Issue 4: Missing Revenue & Subscription Dashboard
**Problem**: No visibility into:
- Total revenue
- Active vs. expired subscriptions
- Subscription plan distribution
- Payment gateway status

### Issue 5: Missing Tutor Performance Analytics
**Problem**: No aggregate metrics for:
- Most used tutor subjects
- Average session duration by subject
- Student satisfaction by subject
- Questions per session trends

---

## Implementation Plan

### Phase 1: Enhance System Health Dashboard with Live Metrics

**File**: `src/components/dashboard/SystemHealthDashboard.tsx`

Add new real-time metrics sections:

#### 1.1 Today's Activity Section
```typescript
// New queries to add in fetchSystemMetrics():

// Sessions today
const { count: sessionsToday } = await supabase
  .from('teaching_sessions')
  .select('*', { count: 'exact', head: true })
  .gte('started_at', new Date().toISOString().split('T')[0]);

// Tests completed today
const { count: testsToday } = await supabase
  .from('mastery_test_sessions')
  .select('*', { count: 'exact', head: true })
  .eq('status', 'completed')
  .gte('completed_at', new Date().toISOString().split('T')[0]);

// Active sessions (in_progress)
const { count: activeSessions } = await supabase
  .from('teaching_sessions')
  .select('*', { count: 'exact', head: true })
  .is('completed_at', null)
  .gte('started_at', new Date(Date.now() - 3600000).toISOString()); // Last hour

// New signups today
const { count: signupsToday } = await supabase
  .from('profiles')
  .select('*', { count: 'exact', head: true })
  .gte('created_at', new Date().toISOString().split('T')[0]);
```

#### 1.2 Real-Time Activity Cards
Add 4 new metric cards:
- **Sessions Today**: Live count of teaching sessions
- **Active Users Now**: Estimated from recent sessions
- **Tests Completed Today**: Mastery tests with status='completed'
- **New Signups Today**: Profile records created today

#### 1.3 Weekly Trends Chart
Add a chart showing:
- Sessions per day (last 7 days)
- Tests completed per day
- New signups per day

---

### Phase 2: Create Live Activity Feed Component

**New File**: `src/components/dashboard/AdminLiveActivityFeed.tsx`

Create a real-time activity feed using Supabase realtime subscriptions:

```typescript
// Subscribe to multiple tables for real-time updates
const channels = [
  supabase.channel('admin-profiles').on('postgres_changes', { 
    event: 'INSERT', 
    schema: 'public', 
    table: 'profiles' 
  }, handleNewUser),
  
  supabase.channel('admin-sessions').on('postgres_changes', { 
    event: '*', 
    schema: 'public', 
    table: 'teaching_sessions' 
  }, handleSessionUpdate),
  
  supabase.channel('admin-tests').on('postgres_changes', { 
    event: 'UPDATE', 
    schema: 'public', 
    table: 'mastery_test_sessions',
    filter: 'status=eq.completed' 
  }, handleTestComplete),
];
```

Display format:
```text
┌─────────────────────────────────────────────┐
│ 🟢 Live Activity Feed                       │
├─────────────────────────────────────────────┤
│ 2 min ago  👤 New student signup: test@...  │
│ 5 min ago  📚 Math session completed        │
│ 8 min ago  ✅ Mastery test passed (82%)     │
│ 12 min ago 💬 Physics tutor session started │
└─────────────────────────────────────────────┘
```

---

### Phase 3: Add User Engagement Analytics Tab

**File**: `src/components/dashboard/SystemHealthDashboard.tsx`

Add a new "Engagement" tab with:

#### 3.1 Active User Metrics
```typescript
// Daily Active Users (DAU)
const { count: dau } = await supabase
  .from('teaching_sessions')
  .select('student_id', { count: 'exact', head: true })
  .gte('started_at', new Date().toISOString().split('T')[0])
  .distinct();

// Weekly Active Users (WAU)  
const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
const { count: wau } = await supabase
  .from('teaching_sessions')
  .select('student_id', { count: 'exact', head: true })
  .gte('started_at', sevenDaysAgo.toISOString())
  .distinct();
```

#### 3.2 Session Analytics
- Average session duration
- Sessions per user
- Most active hours
- Subject popularity distribution

---

### Phase 4: Add Subscription & Revenue Dashboard

**New File**: `src/components/dashboard/AdminRevenueMetrics.tsx`

Add revenue visibility:

```typescript
// Total revenue
const { data: paymentData } = await supabase
  .from('payments')
  .select('amount, status, created_at')
  .eq('status', 'completed');

const totalRevenue = paymentData?.reduce((sum, p) => sum + p.amount, 0) || 0;

// Subscription distribution
const { data: subscriptions } = await supabase
  .from('subscriptions')
  .select('plan_type, status')
  .eq('status', 'active');

// Breakdown by plan
const planCounts = subscriptions?.reduce((acc, s) => {
  acc[s.plan_type] = (acc[s.plan_type] || 0) + 1;
  return acc;
}, {});
```

Display metrics:
- Total Revenue (₹)
- Active Subscriptions by Plan (pie chart)
- Monthly Recurring Revenue (MRR)
- Questions Used vs. Quota

---

### Phase 5: Add Tutor Analytics Section

**New File**: `src/components/dashboard/TutorAnalyticsDashboard.tsx`

Track tutor performance:

```typescript
// Sessions by subject
const { data: sessionsBySubject } = await supabase
  .from('teaching_sessions')
  .select('subject')
  .not('subject', 'is', null);

// Group and count
const subjectCounts = sessionsBySubject?.reduce((acc, s) => {
  acc[s.subject] = (acc[s.subject] || 0) + 1;
  return acc;
}, {});

// Average session duration by subject
const { data: durationData } = await supabase
  .from('teaching_sessions')
  .select('subject, session_duration_minutes')
  .not('session_duration_minutes', 'is', null);
```

Display:
- Top 10 subjects by usage (bar chart)
- Average session duration by subject
- Session completion rate
- Questions asked per session

---

### Phase 6: Integrate All Components into Admin Dashboard

**File**: `src/components/dashboard/AdminDashboard.tsx`

Add new tabs:
```typescript
<TabsTrigger value="activity">
  <Activity className="h-4 w-4" />
  <span>Live Activity</span>
</TabsTrigger>

<TabsTrigger value="engagement">
  <Users className="h-4 w-4" />
  <span>Engagement</span>
</TabsTrigger>

<TabsTrigger value="revenue">
  <DollarSign className="h-4 w-4" />
  <span>Revenue</span>
</TabsTrigger>

<TabsTrigger value="tutors">
  <GraduationCap className="h-4 w-4" />
  <span>Tutor Analytics</span>
</TabsTrigger>
```

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `src/components/dashboard/SystemHealthDashboard.tsx` | **MODIFY** | Add today's activity metrics, weekly trends chart, engagement tab |
| `src/components/dashboard/AdminLiveActivityFeed.tsx` | **CREATE** | Real-time activity feed with Supabase realtime |
| `src/components/dashboard/AdminRevenueMetrics.tsx` | **CREATE** | Subscription and payment analytics |
| `src/components/dashboard/TutorAnalyticsDashboard.tsx` | **CREATE** | Subject-wise tutor performance |
| `src/components/dashboard/AdminDashboard.tsx` | **MODIFY** | Add new tabs for engagement, revenue, tutors |

---

## Real-Time Data Sources

All metrics will query actual database tables:

| Metric | Source Table | Query |
|--------|--------------|-------|
| Total Students | `profiles` | `WHERE role = 'student'` |
| Sessions Today | `teaching_sessions` | `WHERE started_at >= today` |
| Tests Completed | `mastery_test_sessions` | `WHERE status = 'completed'` |
| Active Sessions | `teaching_sessions` | `WHERE completed_at IS NULL` |
| Revenue | `payments` | `WHERE status = 'completed'` |
| Subscriptions | `subscriptions` | `GROUP BY plan_type` |
| Subject Usage | `teaching_sessions` | `GROUP BY subject` |
| DNA Activity | `dna_update_events` | Real-time subscription |
| EduCoins | `educoin_transactions` | Aggregate by type |

---

## Auto-Refresh Strategy

1. **Polling**: Refresh key metrics every 60 seconds
2. **Real-time**: Subscribe to critical tables for instant updates
3. **Manual Refresh**: Add refresh button to each dashboard section

```typescript
useEffect(() => {
  fetchMetrics();
  const interval = setInterval(fetchMetrics, 60000); // 1 minute
  
  // Real-time subscription for immediate updates
  const channel = supabase
    .channel('admin-realtime')
    .on('postgres_changes', { event: '*', schema: 'public' }, fetchMetrics)
    .subscribe();
    
  return () => {
    clearInterval(interval);
    supabase.removeChannel(channel);
  };
}, []);
```

---

## Testing Checklist

After implementation:

1. ✅ System Health shows real student count (currently 16)
2. ✅ Sessions Today updates when new sessions start
3. ✅ Live Activity Feed shows real-time events
4. ✅ Engagement metrics calculate DAU/WAU from actual data
5. ✅ Revenue shows actual payment totals (currently ₹0)
6. ✅ Tutor Analytics shows subject distribution from 165 sessions
7. ✅ All charts use real data, not hardcoded values
8. ✅ Refresh button updates all metrics instantly
9. ✅ Real-time subscriptions fire on database changes

---

## Expected Result

**Before**: Admin sees mostly zeros or static mock data

**After**: Admin sees live, accurate metrics:
```text
┌────────────────────────────────────────────┐
│ System Health Dashboard                    │
├────────────────────────────────────────────┤
│ Students: 16      Sessions Today: 3        │
│ Tests Today: 2    Active Now: 1            │
│ Revenue: ₹0       Subscriptions: 4 active  │
├────────────────────────────────────────────┤
│ 📊 Weekly Trends                           │
│ [Live chart with real session/test data]   │
├────────────────────────────────────────────┤
│ 🔴 Live Activity                           │
│ Real-time feed of platform events          │
└────────────────────────────────────────────┘
```
