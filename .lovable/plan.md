

# Plan: Create a Print-Ready Code Portfolio Page

## What
A new page at `/ip-portfolio` that renders all 20 core IP source code files in a clean, syntax-highlighted, print-optimized layout. The user opens this page and uses **Ctrl+P / Cmd+P → Save as PDF** in their browser to get a professional PDF document.

## Page Structure
- **Cover section**: Title ("VidyaMitra -- Proprietary Source Code Portfolio"), date, copyright notice
- **Table of Contents**: Numbered list of all files with categories
- **Code sections**: Each file rendered with a header (file path, category label) and the full source code in a monospace font with line numbers
- **Print CSS**: `@media print` styles that ensure clean page breaks between files, hide navigation/footer, and use a readable monospace font

## Files to Include (20 files, 4 categories)

**Category 1 -- Learning DNA Engine (Core IP)**
1. `supabase/functions/_shared/learningDNA.ts`
2. `supabase/functions/learning-dna-engine/index.ts`
3. `supabase/functions/_shared/tutorDNAIntegration.ts`
4. `supabase/functions/_shared/engagementTracking.ts`

**Category 2 -- Drishti OCR & Analysis (Core IP)**
5. `supabase/functions/drishti-scan/index.ts`
6. `supabase/functions/drishti-result/index.ts`
7. `supabase/functions/drishti-history/index.ts`
8. `supabase/functions/_shared/imageProcessing.ts`

**Category 3 -- Socratic Teaching Protocol (Core IP)**
9. `supabase/functions/_shared/socraticTeachingProtocol.ts`
10. `supabase/functions/_shared/conversationalGuardrails.ts`
11. `supabase/functions/_shared/tutorMemory.ts`
12. `supabase/functions/_shared/humanTutorPrompt.ts`
13. `supabase/functions/_shared/languageEnforcement.ts`

**Category 4 -- API Licensing Infrastructure**
14. `supabase/functions/_shared/apiKeyValidator.ts`
15. `supabase/functions/api-drishti-scan/index.ts`
16. `supabase/functions/api-drishti-history/index.ts`
17. `supabase/functions/api-learning-dna/index.ts`
18. `supabase/functions/_shared/rateLimiting.ts`
19. `supabase/functions/_shared/aiRetry.ts`
20. `supabase/functions/_shared/textbookIntegration.ts`

## How It Works
- The page fetches each file's raw content at build time by importing them as raw strings (using Vite's `?raw` import suffix for local files). Since these are edge function files not in the Vite bundle, the page will instead embed the code as string constants directly in the component.
- Each file is rendered inside a `<pre><code>` block with line numbers
- Print CSS ensures: page breaks before each file section, no sidebar/nav, black text on white background, 9pt monospace font

## Implementation
1. Create `src/pages/IPPortfolio.tsx` -- single self-contained page component with all 20 file contents embedded as constants, rendered with print-optimized CSS
2. Add route `/ip-portfolio` in `App.tsx`
3. Add `@media print` styles in the component for clean PDF output

## Important Note
Since edge function files can't be imported into the frontend bundle, I'll read each file and embed the source code as template literal strings directly in the component. This is a one-time snapshot for IP filing purposes.

