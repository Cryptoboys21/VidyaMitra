
# Complete Fix for Roadmap Edge Function Error + Concept Mastery Section

## Executive Summary

I've identified the **root causes** for both issues:

### Issue 1: Roadmap Generation Edge Function Error

**Error**: `FunctionsHttpError: Edge Function returned a non-2xx status code` (500) with `{"error":"Unauthorized"}`

**Root Cause**: The `generate-adaptive-roadmap` edge function uses an **incorrect authentication pattern** that fails to validate the user token.

| Broken Pattern (generate-adaptive-roadmap) | Working Pattern (generate-practice-questions) |
|-------------------------------------------|-----------------------------------------------|
| Uses `SUPABASE_ANON_KEY` | Uses `SUPABASE_SERVICE_ROLE_KEY` |
| Passes auth via `global: { headers: { Authorization: authHeader } }` | Creates client with service key |
| Calls `supabase.auth.getUser()` **without token** | Extracts token: `authHeader.replace('Bearer ', '')` |
| ❌ Token not passed to getUser → **FAILS** | ✅ Passes token: `getUser(token)` → **WORKS** |

### Issue 2: Concept Mastery Section Empty

**Root Cause**: The ConceptMastery component queries `learning_paths.concepts_mastered` and `teaching_sessions.concepts_covered`, which are only populated by the `tutor-chemistry` edge function. All other 41 tutor functions don't extract concepts.

**Solution**: Use `chapter_topic_progress` table which already has real student progress data.

---

## Fix 1: generate-adaptive-roadmap Edge Function

**File**: `supabase/functions/generate-adaptive-roadmap/index.ts`

### Current Code (Lines 127-144)

```typescript
try {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) throw new Error('No authorization header');

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: authHeader } }
  });

  // Also create service role client for DNA access
  const supabaseService = createClient(
    supabaseUrl,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Unauthorized');
```

### Fixed Code

```typescript
try {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'No authorization header' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  
  // Use service role client for all operations
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Extract token and validate user
  const token = authHeader.replace('Bearer ', '');
  const { data: { user }, error: userError } = await supabase.auth.getUser(token);
  
  if (userError || !user) {
    console.error('[generate-adaptive-roadmap] Auth error:', userError);
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
```

### Also Remove Duplicate Service Client

Lines 137-141 can be removed since we now use service key for the main client:

```typescript
// REMOVE these lines:
// Also create service role client for DNA access
const supabaseService = createClient(
  supabaseUrl,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);
```

### Update DNA Fetch (Line 163)

Change from `supabaseService` to `supabase`:

```typescript
// Before:
const studentDNA = await getStudentDNA(supabaseService, user.id);

// After:
const studentDNA = await getStudentDNA(supabase, user.id);
```

---

## Fix 2: ConceptMastery Component

**File**: `src/components/dashboard/ConceptMastery.tsx`

### Changes Required

1. **Add query for `chapter_topic_progress` table** - This table has actual student progress data
2. **Map topics to concept format** - Convert textbook topic progress to concept display
3. **Add subject detection from chapter title** - Derive subject from chapter names
4. **Improve empty state messaging** - Show helpful guidance when no data exists

### Data Query Addition

```typescript
// Add this query after existing queries
const { data: topicProgress, error: topicError } = await supabase
  .from('chapter_topic_progress')
  .select('*')
  .eq('student_id', studentId);

if (topicError) {
  console.error('Error fetching topic progress:', topicError);
}

// Process textbook topic progress as concepts
topicProgress?.forEach(topic => {
  // Skip locked topics - they shouldn't show in concepts
  if (topic.mastery_status === 'locked') return;
  
  const key = `${topic.chapter_title}-${topic.topic_name}`;
  
  let status: 'mastered' | 'in-progress' | 'struggling' = 'in-progress';
  if (topic.mastery_status === 'mastered') {
    status = 'mastered';
  } else if (topic.mastery_score < 50 && topic.attempts > 0) {
    status = 'struggling';
  }
  
  // Detect subject from chapter title
  const detectedSubject = getSubjectFromChapter(topic.chapter_title);
  
  conceptMap.set(key, {
    name: topic.topic_name,
    subject: detectedSubject,
    timesEncountered: topic.attempts || 1,
    sessionsWithConcept: topic.attempts || 1,
    lastSeen: topic.updated_at,
    status
  });
});
```

### Subject Detection Helper Function

```typescript
const getSubjectFromChapter = (chapterTitle: string): string => {
  const chapterLower = chapterTitle.toLowerCase();
  
  // Math patterns
  if (chapterLower.includes('equation') || chapterLower.includes('quadratic') || 
      chapterLower.includes('algebra') || chapterLower.includes('geometry') ||
      chapterLower.includes('linear') || chapterLower.includes('polynomial')) {
    return 'Mathematics';
  }
  
  // Science/Physics patterns
  if (chapterLower.includes('gravitation') || chapterLower.includes('motion') ||
      chapterLower.includes('force') || chapterLower.includes('energy') ||
      chapterLower.includes('heat') || chapterLower.includes('light') ||
      chapterLower.includes('electricity') || chapterLower.includes('magnetism')) {
    return 'Science';
  }
  
  // Chemistry patterns
  if (chapterLower.includes('chemical') || chapterLower.includes('element') ||
      chapterLower.includes('reaction') || chapterLower.includes('periodic') ||
      chapterLower.includes('acid') || chapterLower.includes('base') ||
      chapterLower.includes('carbon') || chapterLower.includes('compound')) {
    return 'Chemistry';
  }
  
  // Biology patterns
  if (chapterLower.includes('cell') || chapterLower.includes('organism') ||
      chapterLower.includes('life') || chapterLower.includes('reproduction') ||
      chapterLower.includes('heredity') || chapterLower.includes('evolution')) {
    return 'Biology';
  }
  
  // History patterns
  if (chapterLower.includes('empire') || chapterLower.includes('dynasty') ||
      chapterLower.includes('war') || chapterLower.includes('independence') ||
      chapterLower.includes('freedom') || chapterLower.includes('revolution')) {
    return 'History';
  }
  
  // Geography patterns
  if (chapterLower.includes('climate') || chapterLower.includes('resource') ||
      chapterLower.includes('agriculture') || chapterLower.includes('industry') ||
      chapterLower.includes('mineral') || chapterLower.includes('water')) {
    return 'Geography';
  }
  
  return 'General';
};
```

### Improved Empty State

```tsx
{filteredConcepts.length === 0 ? (
  <Card className="col-span-full">
    <CardContent className="flex flex-col items-center justify-center py-12 text-center">
      <BookOpen className="h-12 w-12 text-muted-foreground/50 mb-4" />
      <h3 className="font-semibold text-lg mb-2">{t('dashboard.noConceptsTracked')}</h3>
      <p className="text-muted-foreground text-sm max-w-md mb-4">
        {t('dashboard.startLearningToTrack')}
      </p>
      <Button 
        variant="outline" 
        onClick={() => window.location.hash = '#textbook'}
        className="gap-2"
      >
        <BookOpen className="h-4 w-4" />
        {t('dashboard.goToTextbook')}
      </Button>
    </CardContent>
  </Card>
) : (
  // existing concept cards rendering
)}
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `supabase/functions/generate-adaptive-roadmap/index.ts` | Fix authentication pattern - use SERVICE_ROLE_KEY and pass token to getUser() |
| `src/components/dashboard/ConceptMastery.tsx` | Add chapter_topic_progress query, add subject detection, improve empty state |
| `src/lib/translations.ts` | Add translation keys for new empty state messages |

---

## Implementation Order

1. **Fix edge function first** - Update authentication in `generate-adaptive-roadmap`
2. **Deploy and test** - Verify roadmap generation works
3. **Fix ConceptMastery** - Add chapter_topic_progress data source
4. **Add translations** - Add new keys for empty state

---

## Testing Plan

### Roadmap Generation

1. Log into student dashboard
2. Navigate to Roadmap tab
3. Select subject (Mathematics) and exam date
4. Click "Generate Roadmap"
5. Verify roadmap generates successfully without error
6. Verify student context cards populate with data
7. Verify DNA insights appear (if student has DNA data)

### Concept Mastery

1. Navigate to Concepts tab
2. Verify topics from textbook progress appear
3. Verify mastered topics show with green checkmark
4. Verify in-progress topics show with clock icon
5. Verify subject tabs filter correctly
6. Test with user who has no progress - verify helpful empty state

---

## Expected Outcomes

### Before (Current)

**Roadmap:**
- Clicking "Generate Roadmap" shows error toast
- Console shows: `FunctionsHttpError: Edge Function returned a non-2xx status code`
- Edge function logs: `Error: Unauthorized`

**Concepts:**
- Empty section with "No concepts tracked yet"
- No data from textbook progress displayed

### After (Fixed)

**Roadmap:**
- Roadmap generates successfully
- Shows student context cards with learning velocity, consistency, etc.
- Shows DNA insights if available
- Displays week-by-week study plan

**Concepts:**
- Shows topics from textbook progress
- Displays mastery status (mastered/in-progress/struggling)
- Subject tabs filter correctly
- Helpful empty state with navigation to Textbook section
