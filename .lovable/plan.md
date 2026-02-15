

# Fix: Subscription RLS Policy Blocking New User Initialization

## Problem
When a user logs in and has no subscription record, the frontend tries to INSERT a new free subscription. This fails with a **403 RLS error** because the `subscriptions` table has no INSERT policy for authenticated users -- only a service-role policy exists.

The error in the console:
```
new row violates row-level security policy for table "subscriptions"
```

This happens in both `DashboardLayout.tsx` and `StudentDashboard.tsx` where `loadSubscription()` tries to create a free subscription if none exists.

## Root Cause
The `subscriptions` table RLS policies:
- SELECT: Users can read their own subscription (works)
- INSERT: No policy for authenticated users (broken)
- The "Service role can manage subscriptions" policy only works from edge functions, not client-side code

## Solution

Two options, and we should do **both** for robustness:

### 1. Add an RLS INSERT policy for subscriptions
Allow authenticated users to insert a subscription **only for themselves** and **only with the free plan**:

```sql
CREATE POLICY "Users can create their own free subscription"
ON public.subscriptions
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id 
  AND plan_type = 'free'
  AND questions_limit = 10
  AND questions_used = 0
);
```

This is safe because:
- Users can only create subscriptions for their own `user_id`
- They can only create `free` plan subscriptions (can't give themselves premium)
- The limit is locked to 10 questions

### 2. Add an UPDATE policy so the check-quota edge function's daily reset works properly
Also verify there's no missing UPDATE policy that could cause issues later. Currently updates go through the service role, which is fine.

## Implementation Steps

1. **Database migration**: Add the INSERT policy for subscriptions
2. **Verify**: The existing frontend code in `DashboardLayout.tsx` and `StudentDashboard.tsx` will work without any code changes once the RLS policy is in place

## Technical Details
- Only one SQL migration needed
- No frontend code changes required -- the existing `loadSubscription()` logic is correct, it just needs the RLS gate opened for free-tier inserts
- Premium plan upgrades will continue to go through edge functions using the service role key, keeping them secure

