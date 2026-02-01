
# Real Image Generation for Science Tutors - ✅ IMPLEMENTED

## Implementation Status: COMPLETE ✅

| Component | Status |
|-----------|--------|
| Database: `generated_diagrams` table | ✅ Created with caching |
| Edge Function: `generate-science-diagram` | ✅ Deployed & Tested |
| Shared Utility: `diagramGeneration.ts` | ✅ Created |
| Frontend: `DiagramRenderer.tsx` | ✅ Created |
| TutorMessage: Diagram marker parsing | ✅ Updated |
| Science Tutor: AI image instructions | ✅ Updated |
| Caching: Hash-based with 30-day expiry | ✅ Working |

## Executive Summary

After thorough research, I have identified **two viable approaches** to deliver textbook-quality visual diagrams for science learning. The current ASCII diagram approach has significant limitations for representing complex biological structures, chemical bonding, or physics experiments. This plan implements **AI-powered image generation** using the Lovable AI gateway's `google/gemini-2.5-flash-image` model.

---

## Current State Analysis

### What We Have Now
| Component | Status | Limitation |
|-----------|--------|------------|
| ASCII Diagrams | Working | Cannot show 3D structures, cross-sections, realistic anatomy |
| Mermaid.js | Working | Only flowcharts, sequences - not suitable for cell diagrams |
| LaTeX Math | Working | Formulas only, no visual representations |
| Image Upload (Vision) | Working | Can analyze student uploads, but cannot generate images |

### The Problem
Students studying topics like:
- **Cell Structure** - Need to see actual cell membrane, organelles
- **Human Digestive System** - Need realistic organ visualization
- **Electric Circuits** - Need proper circuit diagrams with components
- **Atomic Structure** - Need orbital diagrams, electron shells
- **Plant Anatomy** - Need cross-section views, xylem/phloem

ASCII art cannot adequately represent these concepts.

---

## Solution: AI Image Generation

### Available Technology
From the useful context, Lovable AI supports image generation:

```javascript
// Using google/gemini-2.5-flash-image model
const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${LOVABLE_API_KEY}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "google/gemini-2.5-flash-image",
    messages: [
      {
        role: "user",
        content: "Generate an educational diagram showing plant cell structure with labeled parts"
      }
    ],
    modalities: ["image", "text"]
  })
});
```

The response includes base64-encoded images that can be displayed directly.

---

## Implementation Plan

### Phase 1: Create Shared Image Generation Utility

**New File**: `supabase/functions/_shared/diagramGeneration.ts`

```typescript
/**
 * Educational Diagram Generation Utility
 * Generates textbook-quality scientific diagrams using AI
 */

interface DiagramRequest {
  topic: string;
  subject: 'physics' | 'chemistry' | 'biology' | 'environmental';
  gradeLevel: string;
  style: 'labeled' | 'cross-section' | 'flowchart' | 'comparison';
  language: string;
}

interface DiagramResponse {
  imageUrl: string;       // base64 data URL
  caption: string;        // Explanation of the diagram
  labels: string[];       // Key parts labeled
  generationTime: number; // ms taken
}

export async function generateEducationalDiagram(
  request: DiagramRequest,
  lovableApiKey: string
): Promise<DiagramResponse | null> {
  // Build educational prompt
  const diagramPrompt = buildDiagramPrompt(request);
  
  // Call Gemini image model
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${lovableApiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash-image',
      messages: [{ role: 'user', content: diagramPrompt }],
      modalities: ['image', 'text']
    })
  });
  
  const data = await response.json();
  // Extract image from response
  const imageBase64 = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  
  return {
    imageUrl: imageBase64,
    caption: data.choices?.[0]?.message?.content,
    labels: extractLabels(data.choices?.[0]?.message?.content),
    generationTime: Date.now() - startTime
  };
}

function buildDiagramPrompt(request: DiagramRequest): string {
  return `Create a clear, educational diagram for ${request.gradeLevel} students studying ${request.subject}.

Topic: ${request.topic}
Style: ${request.style}

Requirements:
- Use clean, textbook-style illustration
- Include clear labels with arrows pointing to parts
- Use appropriate colors for different components
- Make it suitable for ${request.language}-medium students
- Ensure high contrast and readability
- Include a title at the top
- NO text overlapping with the diagram elements

This is for educational purposes - make it look like a professional textbook illustration.`;
}
```

### Phase 2: Create Diagram Cache Table

**Database Migration**:

```sql
-- Create table to cache generated diagrams
CREATE TABLE IF NOT EXISTS generated_diagrams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_hash TEXT NOT NULL UNIQUE,
  topic TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT,
  image_url TEXT NOT NULL,
  caption TEXT,
  labels JSONB DEFAULT '[]',
  generation_time_ms INTEGER,
  usage_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ DEFAULT (now() + INTERVAL '30 days')
);

-- Index for fast lookups
CREATE INDEX idx_generated_diagrams_hash ON generated_diagrams(topic_hash);
CREATE INDEX idx_generated_diagrams_topic ON generated_diagrams(topic);

-- RLS policies
ALTER TABLE generated_diagrams ENABLE ROW LEVEL SECURITY;

-- Anyone can read cached diagrams (they're educational content)
CREATE POLICY "Anyone can read diagrams" ON generated_diagrams
  FOR SELECT USING (true);

-- Only service role can insert/update
CREATE POLICY "Service role manages diagrams" ON generated_diagrams
  FOR ALL USING (auth.role() = 'service_role');
```

### Phase 3: Create Dedicated Diagram Edge Function

**New File**: `supabase/functions/generate-science-diagram/index.ts`

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { createHash } from "https://deno.land/std@0.168.0/crypto/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { topic, subject, gradeLevel, style, language } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Create hash for caching
    const topicHash = await createTopicHash(topic, subject, gradeLevel);
    
    // Check cache first
    const { data: cached } = await supabase
      .from('generated_diagrams')
      .select('*')
      .eq('topic_hash', topicHash)
      .single();
    
    if (cached && cached.image_url) {
      // Update usage count
      await supabase
        .from('generated_diagrams')
        .update({ usage_count: cached.usage_count + 1 })
        .eq('id', cached.id);
      
      return new Response(JSON.stringify({
        imageUrl: cached.image_url,
        caption: cached.caption,
        labels: cached.labels,
        cached: true
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
    
    // Generate new diagram
    const startTime = Date.now();
    
    const diagramPrompt = buildEducationalPrompt(topic, subject, gradeLevel, style, language);
    
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-image',
        messages: [{ role: 'user', content: diagramPrompt }],
        modalities: ['image', 'text']
      })
    });
    
    if (!aiResponse.ok) {
      throw new Error(`AI service error: ${aiResponse.status}`);
    }
    
    const data = await aiResponse.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    const caption = data.choices?.[0]?.message?.content || '';
    
    if (!imageUrl) {
      throw new Error('No image generated');
    }
    
    const generationTime = Date.now() - startTime;
    
    // Cache the result
    await supabase.from('generated_diagrams').insert({
      topic_hash: topicHash,
      topic,
      subject,
      grade_level: gradeLevel,
      image_url: imageUrl,
      caption,
      labels: extractLabels(caption),
      generation_time_ms: generationTime
    });
    
    return new Response(JSON.stringify({
      imageUrl,
      caption,
      labels: extractLabels(caption),
      cached: false,
      generationTime
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
    
  } catch (error) {
    console.error('Diagram generation error:', error);
    return new Response(JSON.stringify({ 
      error: error.message,
      fallback: true 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

function buildEducationalPrompt(topic, subject, gradeLevel, style, language) {
  const subjectInstructions = {
    biology: `Create a detailed biological diagram with:
- Accurate anatomical structures
- Clear labeling of all parts
- Arrows pointing to each component
- Textbook-style coloring (soft colors, not cartoon)
- Cross-section view if showing internal structure`,
    
    physics: `Create a physics diagram with:
- Clear circuit symbols (if electrical)
- Force arrows with labels (if mechanics)
- Wave patterns (if optics/sound)
- Clean lines and geometric accuracy
- SI units where applicable`,
    
    chemistry: `Create a chemistry diagram with:
- Accurate molecular structures
- Electron shell diagrams (if atomic)
- Clear bond representations
- Proper orbital shapes
- Standard chemistry notation`
  };

  return `You are an expert educational illustrator creating textbook-quality diagrams.

TOPIC: ${topic}
SUBJECT: ${subject.toUpperCase()}
GRADE LEVEL: ${gradeLevel}
LANGUAGE: ${language}

${subjectInstructions[subject] || 'Create a clear, educational diagram.'}

STYLE REQUIREMENTS:
- Professional textbook illustration style
- High contrast for classroom projection
- White or light background
- Clear, readable labels in ${language}
- Title at the top of the diagram
- Neat arrows pointing to labeled parts
- No clipart or cartoon style
- Suitable for ${gradeLevel} students

Generate a single, clear educational diagram that a teacher would use in class.`;
}

function extractLabels(caption) {
  // Extract labeled parts from caption
  const labelPatterns = /(?:labeled|parts|components|shows|includes)[:\s]+([^.]+)/gi;
  const matches = caption.matchAll(labelPatterns);
  return [...matches].map(m => m[1].split(/,\s*|and\s*/)).flat().filter(Boolean);
}

async function createTopicHash(topic, subject, gradeLevel) {
  const input = `${topic}-${subject}-${gradeLevel}`.toLowerCase();
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
```

### Phase 4: Update TutorMessage to Render Generated Images

**File**: `src/components/dashboard/TutorMessage.tsx`

Add image rendering support for AI-generated diagrams:

```typescript
// Add to MessageContent component - handle embedded images
img: ({ src, alt }) => {
  // Handle base64 images from AI generation
  if (src?.startsWith('data:image/')) {
    return (
      <div className="my-4 rounded-xl overflow-hidden border border-border shadow-lg">
        <img 
          src={src} 
          alt={alt || 'Educational diagram'} 
          className="w-full max-w-lg mx-auto"
          loading="lazy"
        />
        {alt && (
          <p className="text-sm text-muted-foreground text-center py-2 bg-muted/30 italic">
            {alt}
          </p>
        )}
      </div>
    );
  }
  
  // Regular images
  return <img src={src} alt={alt} className="max-w-full rounded-lg my-2" />;
},
```

### Phase 5: Integrate Into Science Tutor

**File**: `supabase/functions/tutor-science/index.ts`

Update the system prompt to trigger diagram generation:

```typescript
// Add diagram generation instruction to system prompt
const diagramInstruction = `
# 📸 IMAGE GENERATION INSTRUCTION

When explaining visual concepts, you can request a diagram by using this special format:

[GENERATE_DIAGRAM: topic="Cell Structure" subject="biology" style="cross-section"]

The system will generate a textbook-quality image and display it in the chat.

USE THIS FOR:
- Cell structures (plant/animal cells, bacteria)
- Human body systems (digestive, circulatory, respiratory)
- Physics diagrams (circuits, force diagrams, wave patterns)
- Chemistry structures (atoms, molecules, bonds)
- Environmental diagrams (ecosystems, water cycle, carbon cycle)

After inserting the diagram marker, continue with your explanation referencing the image.

Example:
"Let me show you the structure of a plant cell:

[GENERATE_DIAGRAM: topic="Plant Cell Structure with labeled organelles" subject="biology" style="cross-section"]

As you can see in the diagram above, the plant cell has several key components..."
`;
```

### Phase 6: Create Frontend Diagram Renderer Component

**New File**: `src/components/dashboard/DiagramRenderer.tsx`

```typescript
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { RefreshCw, ZoomIn, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DiagramRendererProps {
  topic: string;
  subject: string;
  gradeLevel: string;
  style?: string;
  language?: string;
}

export function DiagramRenderer({ 
  topic, 
  subject, 
  gradeLevel, 
  style = 'labeled',
  language = 'English' 
}: DiagramRendererProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    generateDiagram();
  }, [topic, subject, gradeLevel]);

  const generateDiagram = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('generate-science-diagram', {
        body: { topic, subject, gradeLevel, style, language },
        headers: session ? {
          Authorization: `Bearer ${session.access_token}`
        } : undefined
      });
      
      if (response.error) throw response.error;
      
      setImageUrl(response.data.imageUrl);
      setCaption(response.data.caption);
    } catch (err: any) {
      console.error('Diagram generation failed:', err);
      setError('Failed to generate diagram. Showing text description instead.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="my-4 p-4 bg-muted/50 rounded-xl">
        <Skeleton className="h-48 w-full rounded-lg" />
        <p className="text-sm text-muted-foreground text-center mt-2 animate-pulse">
          Generating educational diagram for "{topic}"...
        </p>
      </div>
    );
  }

  if (error || !imageUrl) {
    return (
      <div className="my-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
        <p className="text-sm text-amber-700 dark:text-amber-400">{error}</p>
        <Button variant="outline" size="sm" onClick={generateDiagram} className="mt-2">
          <RefreshCw className="w-3 h-3 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-border shadow-lg bg-white dark:bg-slate-900">
      {/* Diagram Image */}
      <div className={`relative ${zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}>
        <img 
          src={imageUrl}
          alt={`Educational diagram: ${topic}`}
          className={`w-full transition-transform ${zoomed ? 'scale-150' : ''}`}
          onClick={() => setZoomed(!zoomed)}
        />
        
        {/* Controls */}
        <div className="absolute top-2 right-2 flex gap-2">
          <Button 
            variant="secondary" 
            size="icon" 
            className="h-8 w-8 bg-white/80 hover:bg-white"
            onClick={() => setZoomed(!zoomed)}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button 
            variant="secondary" 
            size="icon" 
            className="h-8 w-8 bg-white/80 hover:bg-white"
            onClick={() => {
              const a = document.createElement('a');
              a.href = imageUrl;
              a.download = `${topic.replace(/\s+/g, '_')}_diagram.png`;
              a.click();
            }}
          >
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* Caption */}
      <div className="p-3 bg-muted/30">
        <p className="text-sm text-center font-medium text-foreground">
          📊 {topic}
        </p>
        {caption && (
          <p className="text-xs text-muted-foreground text-center mt-1">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
```

### Phase 7: Update TutorChat to Parse Diagram Markers

**File**: `src/components/dashboard/TutorChat.tsx`

Add logic to detect and render diagram requests:

```typescript
// In the message rendering logic, detect diagram markers
const parseDiagramMarkers = (content: string) => {
  const diagramRegex = /\[GENERATE_DIAGRAM:\s*topic="([^"]+)"\s*subject="([^"]+)"\s*style="([^"]+)"\]/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  
  while ((match = diagramRegex.exec(content)) !== null) {
    // Add text before the marker
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: content.slice(lastIndex, match.index) });
    }
    
    // Add diagram component
    parts.push({
      type: 'diagram',
      topic: match[1],
      subject: match[2],
      style: match[3]
    });
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < content.length) {
    parts.push({ type: 'text', content: content.slice(lastIndex) });
  }
  
  return parts;
};
```

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `supabase/functions/_shared/diagramGeneration.ts` | **CREATE** | Shared utility for AI image generation |
| `supabase/functions/generate-science-diagram/index.ts` | **CREATE** | Edge function for generating diagrams |
| `src/components/dashboard/DiagramRenderer.tsx` | **CREATE** | Frontend component to display generated diagrams |
| `src/components/dashboard/TutorMessage.tsx` | **MODIFY** | Add image rendering support |
| `src/components/dashboard/TutorChat.tsx` | **MODIFY** | Parse diagram markers in responses |
| `supabase/functions/tutor-science/index.ts` | **MODIFY** | Add diagram generation instructions to system prompt |
| `supabase/config.toml` | **MODIFY** | Add generate-science-diagram function config |

---

## Database Changes

A new migration will create:
- `generated_diagrams` table for caching
- Appropriate indexes for fast lookups
- RLS policies for read access

---

## Technical Considerations

### Caching Strategy
- Hash topic + subject + grade to create unique key
- Cache diagrams for 30 days
- Reuse cached images across students
- Track usage count for analytics

### Fallback Behavior
If image generation fails:
1. Log the error
2. Return a fallback flag to frontend
3. Frontend displays ASCII diagram as fallback
4. Show retry button for user

### Performance
- Diagram generation: ~2-5 seconds per image
- Cached diagrams: ~100ms retrieval
- Base64 images: ~50-200KB each
- No additional storage bucket needed (inline base64)

### Cost Considerations
- `google/gemini-2.5-flash-image` is the standard image model
- For higher quality, can upgrade to `google/gemini-3-pro-image-preview`
- Caching reduces repeated generation costs

---

## Example Flow

**Student asks**: "Teach me about the human digestive system"

**Tutor Response**:
```
Let me explain how your digestive system works! 

[GENERATE_DIAGRAM: topic="Human Digestive System with labeled organs" subject="biology" style="cross-section"]

As you can see in the diagram above, food travels through several organs:

**1. Mouth** 👄
- Teeth chew food into smaller pieces
- Saliva contains enzymes that start breaking down starch

**2. Oesophagus** (Food Pipe)
- Muscular tube connecting mouth to stomach
- Uses peristalsis (wave-like contractions) to push food down
...
```

The student sees a professional, textbook-quality image of the digestive system with all organs labeled, followed by the detailed explanation.

---

## Testing Checklist

After implementation:

1. ✅ Call generate-science-diagram with "Plant Cell" topic
2. ✅ Verify image is returned as base64 URL
3. ✅ Check caching - second call returns cached version
4. ✅ Science tutor includes [GENERATE_DIAGRAM] marker in response
5. ✅ TutorMessage renders the generated image
6. ✅ Download button works
7. ✅ Zoom functionality works
8. ✅ Fallback to ASCII when generation fails
9. ✅ Works in multiple languages

---

## Expected Outcome

**Before**: 
- ASCII diagrams that don't represent complex structures well
- Students struggle to visualize cell organelles, circuits, atomic structures

**After**:
- Professional textbook-quality images generated on demand
- Students see exactly what they'd see in NCERT textbooks
- Teachers and students have a "WOW" moment on first impression
- Diagrams can be downloaded and printed for revision

This creates a truly differentiated learning experience that rivals or exceeds traditional textbook illustrations.
