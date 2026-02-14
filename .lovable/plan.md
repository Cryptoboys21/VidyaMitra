

# Fix Principal Mockup — Invisible Bar Chart

## Problem
In the Principal Dashboard mockup inside `PratibimbFeatures.tsx`, the "Class Performance" bar chart shows empty space with only labels at the bottom. The colored bars (10-A, 10-B, 9-A) are not rendering because:

- The bar wrapper uses `style={{ height: "85%" }}` (percentage height)
- Its direct parent is a flex-col div without an explicit height
- CSS percentage heights require the parent to have a defined height — without it, the bars collapse to 0px

## Fix
**File**: `src/components/pratibimb/PratibimbFeatures.tsx` (lines 15-28)

Restructure the bar chart so each bar column has an explicit height and bars render correctly:

1. Give each bar column `h-full` so it fills the `h-20` container
2. Restructure the bar layout: use a wrapper with `flex-grow` for the bar area and keep the label outside
3. The inner colored bar uses `absolute bottom-0` positioning with percentage height, which will now resolve correctly against the explicitly-sized parent

### Current broken structure:
```
Container (h-20, flex, items-end)
  Column (flex-1, flex-col) -- NO explicit height
    Bar div (height: 85%) -- percentage fails, collapses to 0
    Label span
```

### Fixed structure:
```
Container (h-20, flex, items-end)
  Column (flex-1, flex-col, h-full)
    Bar area (flex-1, relative) -- takes remaining space
      Colored bar (absolute, bottom-0, height: 85%) -- resolves against parent
    Label span
```

## Technical Details

### File Modified
- `src/components/pratibimb/PratibimbFeatures.tsx` — lines 20-27 of PrincipalMockup component

### Change
Replace the bar rendering logic so each column gets `h-full` and the bar uses absolute bottom positioning within a flex-1 relative container. This is a ~8 line CSS-only fix, no new dependencies.
