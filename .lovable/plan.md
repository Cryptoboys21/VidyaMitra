

# Fix Plan: Add Logout Option to Admin Dashboard

## Problem Identified

The Admin Dashboard has no logout button. When `view === 'admin'` in `Dashboard.tsx`, the `AdminDashboard` component is rendered directly without any header wrapper containing navigation controls or logout functionality.

**Evidence from code:**

```typescript
// Dashboard.tsx lines 134-143
if (view === 'admin') {
  if (profile?.role !== 'admin') {
    toast.error("Unauthorized: Admin access required");
    setView('default');
    setSearchParams({});
    return null;
  }
  return <AdminDashboard />;  // <-- No header, no logout button!
}
```

Compare this to the UPSC Dashboard (lines 166-185) which properly wraps the dashboard in a header with logout button.

---

## Solution

Wrap the `AdminDashboard` component in a proper layout with a header that includes:
1. Title showing "Admin Control Panel"
2. Navigation buttons (back to student dashboard if applicable)
3. Language switcher
4. Logout button

---

## Implementation

### File: `src/pages/Dashboard.tsx`

**Current Code (lines 134-143):**
```typescript
if (view === 'admin') {
  if (profile?.role !== 'admin') {
    toast.error("Unauthorized: Admin access required");
    setView('default');
    setSearchParams({});
    return null;
  }
  return <AdminDashboard />;
}
```

**Fixed Code:**
```typescript
if (view === 'admin') {
  if (profile?.role !== 'admin') {
    toast.error("Unauthorized: Admin access required");
    setView('default');
    setSearchParams({});
    return null;
  }
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Admin Control Panel</h1>
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setSearchParams({})}
            >
              Back to Dashboard
            </Button>
            <LanguageSwitcher variant="minimal" />
            <Button onClick={handleLogout} variant="outline" size="sm">
              {t('dashboard.logout')}
            </Button>
          </div>
        </div>
      </header>
      <AdminDashboard />
    </div>
  );
}
```

---

## Also Fix: Expert Review Dashboard (Same Issue)

**Current Code (lines 146-154):**
```typescript
if (view === 'expert-review') {
  if (profile?.role !== 'reviewer' && profile?.role !== 'admin') {
    toast.error("Unauthorized: Expert access required");
    setView('default');
    setSearchParams({});
    return null;
  }
  return <ExpertReviewDashboard />;
}
```

**Fixed Code:**
```typescript
if (view === 'expert-review') {
  if (profile?.role !== 'reviewer' && profile?.role !== 'admin') {
    toast.error("Unauthorized: Expert access required");
    setView('default');
    setSearchParams({});
    return null;
  }
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Expert Review Dashboard</h1>
          <div className="flex items-center gap-3">
            {profile?.role === 'admin' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSearchParams({ view: 'admin' })}
              >
                <LayoutDashboard className="h-4 w-4 mr-2" />
                Admin Panel
              </Button>
            )}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setSearchParams({})}
            >
              Back to Dashboard
            </Button>
            <LanguageSwitcher variant="minimal" />
            <Button onClick={handleLogout} variant="outline" size="sm">
              {t('dashboard.logout')}
            </Button>
          </div>
        </div>
      </header>
      <ExpertReviewDashboard />
    </div>
  );
}
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `src/pages/Dashboard.tsx` | Wrap `AdminDashboard` and `ExpertReviewDashboard` with header containing logout button |

---

## Testing Checklist

After implementation:

1. Login as admin and navigate to Admin Panel (`?view=admin`)
2. Verify header appears with "Admin Control Panel" title
3. Verify "Back to Dashboard" button works
4. Verify Language switcher appears
5. Verify "Logout" button appears and works (signs out and redirects to home)
6. Same tests for Expert Review Dashboard (`?view=expert-review`)

---

## Expected Result

**Before:**
- Admin Dashboard: No header, no way to logout
- Expert Review Dashboard: No header, no way to logout

**After:**
- Both dashboards have consistent headers with:
  - Title
  - Navigation button (back to main dashboard)
  - Language switcher
  - Logout button

