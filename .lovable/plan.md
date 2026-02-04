

# Fix for "Last Subject" Box Text Overflow Issue

## Problem Identified

In `src/components/dashboard/DashboardHome.tsx` (lines 183-195), the "Last Subject" stat card has a UI bug where long subject names overflow outside the card box.

### Root Causes

| Issue | Location | Problem |
|-------|----------|---------|
| **Conflicting font sizes** | Line 189 | `text-2xl font-bold truncate text-sm` - `text-2xl` and `text-sm` conflict (text-sm wins due to order) |
| **Missing width constraint** | Line 188 | The `<div>` wrapper has no `max-width` or `overflow` control |
| **Truncate not working** | Line 189 | `truncate` requires a width constraint to clip text, but parent has no defined width |

### Current Broken Code
```tsx
<div>
  <p className="text-2xl font-bold truncate text-sm">
    {recentSubject || "—"}
  </p>
  <p className="text-xs text-muted-foreground">Last Subject</p>
</div>
```

The subject name (e.g., "Environmental Studies" or "Computer Science") exceeds the card width and overflows.

---

## Solution

Fix the styling in `DashboardHome.tsx` to properly constrain and truncate long subject names.

### Changes Required

**File:** `src/components/dashboard/DashboardHome.tsx`

#### Fix 1: Add width constraint to parent container

The flex child `<div>` needs a `min-w-0` class to allow truncation to work:

```tsx
// Before (line 188)
<div>

// After
<div className="min-w-0 flex-1">
```

**Why:** In flexbox, children have `min-width: auto` by default, which prevents them from shrinking below their content size. Adding `min-w-0` allows the child to shrink, and `flex-1` makes it take available space.

#### Fix 2: Fix conflicting text classes

Remove the conflicting `text-2xl` and use proper sizing:

```tsx
// Before (line 189)
<p className="text-2xl font-bold truncate text-sm">

// After
<p className="font-semibold truncate max-w-full">
```

**Why:** 
- Remove conflicting `text-2xl` and `text-sm`
- Keep `truncate` for ellipsis
- Add `max-w-full` to ensure width constraint
- Use `font-semibold` for emphasis without being too heavy

---

## Complete Fixed Code Block

```tsx
<Card className="p-4">
  <div className="flex items-center gap-3">
    <div className="p-2 rounded-lg bg-secondary shrink-0">
      <BookOpen className="h-5 w-5 text-secondary-foreground" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="font-semibold truncate" title={recentSubject || undefined}>
        {recentSubject || "—"}
      </p>
      <p className="text-xs text-muted-foreground">Last Subject</p>
    </div>
  </div>
</Card>
```

### Key Changes Summary

| Change | Purpose |
|--------|---------|
| Add `shrink-0` to icon container | Prevent icon from shrinking |
| Add `min-w-0 flex-1` to text container | Allow text to shrink and take available space |
| Remove `text-2xl text-sm` conflict | Use consistent `font-semibold` |
| Keep `truncate` | Shows "..." for long names |
| Add `title` attribute | Shows full name on hover (accessibility) |

---

## Visual Result

**Before:**
```
┌────────────────────────────────┐
│ 📖  Environmental Studies and  │ ← Text overflows
│     Advanced Biology Research  │   outside the card
│     Last Subject               │
└────────────────────────────────┘
```

**After:**
```
┌────────────────────────────────┐
│ 📖  Environmental Studi...     │ ← Text truncates
│     Last Subject               │   with ellipsis
└────────────────────────────────┘
```

---

## Implementation Steps

1. Open `src/components/dashboard/DashboardHome.tsx`
2. Locate the "Last Subject" card (lines 183-195)
3. Apply the fixes to the icon container (add `shrink-0`)
4. Apply the fixes to the text container (add `min-w-0 flex-1`)
5. Fix the conflicting text classes
6. Add title attribute for accessibility

This is a simple CSS fix that will ensure the subject name displays properly within the card bounds on all screen sizes.

