

# Fix: EduCoins Database Function Crash -- The Real Root Cause

## Problem Found

The `award_educoins` database function **crashes on EVERY call** with this error:

```
column reference "monthly_earned" is ambiguous
```

This means no EduCoins have EVER been awarded to ANY student, regardless of the frontend fixes we made earlier. The frontend fixes were correct and necessary, but the database function itself has been broken the entire time.

## Root Cause

The function declares `RETURNS TABLE(... monthly_earned integer ...)` and inside the function body it runs:

```sql
UPDATE educoin_wallets
SET monthly_earned = monthly_earned + v_coins_to_award
```

PostgreSQL cannot tell if `monthly_earned` refers to:
- The `educoin_wallets.monthly_earned` column (intended)
- The `monthly_earned` output parameter from `RETURNS TABLE`

This ambiguity causes a crash on every invocation.

## Solution -- Two Parts

### Part 1: Fix the database function (required)

Recreate the `award_educoins` function with fully qualified column references. All references to table columns inside UPDATE/SELECT statements will use the table name prefix (e.g., `educoin_wallets.monthly_earned`) to eliminate ambiguity.

### Part 2: Retroactively award coins for past activity (one-time data fix)

This student (and potentially others) has earned EduCoins through past activity that were never credited. Based on the data:

| Activity | Attempt | Coins Owed |
|----------|---------|------------|
| Linear Equations mastery (1st attempt pass) | 1 | 100 |
| Linear Equations mastery (2nd attempt pass) | 2 | 50 |
| Gravitation mastery (1st attempt pass) | 1 | 100 |
| Gravitation mastery (2nd attempt pass) | 2 | 50 |
| Gravitation mastery (3rd attempt pass) | 3 | 25 |
| Gravitation mastery (4th attempt pass) | 4 | 10 |
| Gravitation mastery (5th attempt pass) | 5 | 10 |
| **Total** | | **345** |

After fixing the function, we run retroactive awards for all students with uncredited passed mastery tests by calling the fixed `award_educoins` function for each qualifying record.

## Files to Change

| Component | Change |
|-----------|--------|
| Database function `award_educoins` | Fix ambiguous column references by qualifying with table names |
| One-time data migration | Award retroactive EduCoins for all students with passed mastery tests and 0 transactions |

## Technical Details

The fix qualifies every column reference inside the function body:
- `monthly_earned` becomes `educoin_wallets.monthly_earned` in UPDATE statements
- `balance` becomes `educoin_wallets.balance` in UPDATE/SELECT statements
- `lifetime_earned` becomes `educoin_wallets.lifetime_earned`
- Same treatment for `educoin_monthly_limits` columns (`earned_this_month`, `redemptions_count`)
- Output column names in RETURNS TABLE are renamed with an `out_` prefix to avoid any future ambiguity

No frontend code changes needed -- the previous fixes to field names are already correct.

