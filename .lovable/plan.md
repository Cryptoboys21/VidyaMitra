

# Fix: Science Mastery Test Shows "In Progress" After Passing

## Root Cause (Verified, Not Guessed)

The database update works correctly. The `submit_mastery_answer_atomic` function sets `chapter_topic_progress.mastery_status = 'mastered'` in a single transaction. This has been verified in the SQL code.

The bug is a **frontend stale data problem**:

1. Student opens a topic -> `ChapterMasteryPage` loads topic progress, then `textbookView` switches to `'topic'`
2. Student passes mastery test -> database is updated to `mastered`
3. `onTopicComplete` fires -> `setTextbookView('chapter')` switches back
4. `ChapterMasteryPage` re-renders BUT its `useEffect` has dependencies `[studentTextbookId, chapterIndex]` -- neither changed
5. `loadTopicProgress()` never re-runs -- the page shows the OLD "in_progress" status

## Fix

### Change 1: Force ChapterMasteryPage to remount when returning from topic view

In `StudentDashboard.tsx`, add a `key` prop to `ChapterMasteryPage` that changes whenever we navigate back from the topic view. This forces a full remount and fresh data fetch.

Add a counter state: `const [chapterRefreshKey, setChapterRefreshKey] = useState(0);`

In `onTopicComplete`, increment it: `setChapterRefreshKey(prev => prev + 1);`

On the component: `<ChapterMasteryPage key={chapterRefreshKey} ... />`

### Change 2: Safety net - also handle the TutorChat mastery test flow

The same stale-data issue exists in the TutorChat flow (questions tab). When `handleMasteryTestComplete` runs in TutorChat.tsx, there's no refetch of topic progress. Since TutorChat uses a different flow (not textbook-based), this is less critical but should still be addressed by invalidating any cached topic data.

## What This Does NOT Change

- No database changes needed
- No edge function changes needed
- The atomic function and all server-side logic is working correctly
- Only 1 file needs editing: `StudentDashboard.tsx`

## Why This Is The Real Fix

The previous "fixes" (removing setTimeout, calling onComplete immediately) addressed a different symptom -- they ensured `onComplete` fires. But `onComplete` was always firing. The problem was that the receiving page never re-fetched the updated data from the database.

