

# Fix DNA Analytics: Category Distribution, Radar Chart, and Learning Segments

## Problems Found

### 1. Category Distribution - Misleading Calculation
The current `calculateCategoryDistribution` function calculates "average deviation from 0.5" per category, then converts to a percentage of the total. This produces confusing, near-equal numbers because:
- Most patterns sit at 0.5 (neutral/unset), contributing 0 deviation
- The `count` field is set to `Math.round(avgDeviation * 1000)` which is an arbitrary meaningless number
- When all categories have similar small average deviations, they all show ~16-17%, making the pie chart look evenly split regardless of actual data

**Fix**: Replace with a count of **active patterns** (confidence that differs from 0.5) per category, and show the **average confidence of active patterns** as the strength metric. This reflects real student data.

### 2. Category Strength Radar - Empty/Broken
The radar chart uses the same flawed `percentage` value from the distribution calculation. When all categories have similar percentages, the radar forms a tiny uniform shape that appears empty.

**Fix**: Feed the radar chart **average confidence of active patterns** per category (scaled 0-100). From the real data, cognitive patterns average ~65%, error mastery ~80%, behavioral ~70%, etc. -- this will produce a meaningful, visually distinct radar shape.

### 3. Learning Segments - Partially Working
The segment detection checks for hardcoded pattern names like `visual_diagram`, `visual_spatial`, `fast_pacing`, `growth_mindset`, etc. These names DO match the actual database patterns, so segments should show some data. However:
- The threshold of > 0.6 is correct, and real data shows students with values like 0.65, 0.95, etc.
- Student `8fd7f63a` should match: Visual Learners (0.65), Fast Learners (0.95), Night Owls (0.85), Growth Mindset (0.95), Needs Support (0.95)
- Student `bdd94f97` should match: Fast Learners (0.94), Growth Mindset (0.6), Needs Support (0.95)
- If segments show 0, it means the data isn't reaching this function (likely the same RLS/query issue from before, or profiles with `total_interactions = 0` are diluting results)

**Fix**: Filter out profiles with `total_interactions === 0` from segment analysis (they have all patterns at 0.5 and add noise). Also add the count of matching characteristics for richer display.

## Technical Changes

### File: `src/components/dashboard/DNAAnalyticsDashboard.tsx`

**Change 1 - Rewrite `calculateCategoryDistribution`**:
Replace the deviation-based calculation with:
```typescript
const calculateCategoryDistribution = (profiles: any[]): CategoryDistribution[] => {
  const categoryStats: Record<string, { activeCount: number; totalConfidence: number }> = {
    cognitive: { activeCount: 0, totalConfidence: 0 },
    error_mastery: { activeCount: 0, totalConfidence: 0 },
    behavioral: { activeCount: 0, totalConfidence: 0 },
    affective: { activeCount: 0, totalConfidence: 0 },
    meta_cognitive: { activeCount: 0, totalConfidence: 0 },
    performance: { activeCount: 0, totalConfidence: 0 }
  };

  const activeProfiles = profiles.filter(p => (p.total_interactions || 0) > 0);

  activeProfiles.forEach(profile => {
    const categories = getProfileCategories(profile);
    categories.forEach(({ data, category }) => {
      Object.values(data).forEach(val => {
        const v = Number(val);
        if (!isNaN(v) && Math.abs(v - 0.5) > 0.01) {
          categoryStats[category].activeCount++;
          categoryStats[category].totalConfidence += v;
        }
      });
    });
  });

  const totalActive = Object.values(categoryStats)
    .reduce((sum, s) => sum + s.activeCount, 0);

  return Object.entries(categoryStats).map(([category, stats]) => ({
    category,
    count: stats.activeCount,
    percentage: totalActive > 0
      ? Math.round((stats.activeCount / totalActive) * 100)
      : 0,
    avgConfidence: stats.activeCount > 0
      ? Math.round((stats.totalConfidence / stats.activeCount) * 100)
      : 50
  }));
};
```

**Change 2 - Fix radar chart data source**:
Use `avgConfidence` instead of `percentage` for the radar:
```typescript
const radarData = categoryDistribution.map(cat => ({
  subject: CATEGORY_LABELS[cat.category]?.split(' ')[0] || cat.category,
  A: cat.avgConfidence ?? cat.percentage,
  fullMark: 100
}));
```

**Change 3 - Filter inactive profiles from segments**:
```typescript
const activeProfiles = profiles.filter(p => (p.total_interactions || 0) > 0);
// Use activeProfiles instead of profiles in identifyLearningSegments
```

**Change 4 - Update `CategoryDistribution` interface**:
Add `avgConfidence` field to the interface.

### No Database Changes Required
All data exists in the database. The issues are purely in the frontend calculation logic.

## Expected Results After Fix

Based on real data from 3 active students:
- **Category Distribution pie chart**: Will show uneven distribution reflecting actual pattern activity (error_mastery has the most active patterns, performance has many subject-specific ones)
- **Radar chart**: Will show distinct shape -- error_mastery ~75%, cognitive ~60%, behavioral ~65%, affective ~70%, meta_cognitive ~65%, performance ~55%
- **Learning Segments**: Will show: Fast Learners (2-3), Needs Support (2-3), Growth Mindset (2), Night Owls (1), Visual Learners (1)

