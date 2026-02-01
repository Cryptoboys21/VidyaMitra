/**
 * Educational Diagram Generation Utility
 * Generates textbook-quality scientific diagrams using AI image generation
 */

export interface DiagramRequest {
  topic: string;
  subject: 'physics' | 'chemistry' | 'biology' | 'environmental' | 'science';
  gradeLevel: string;
  style: 'labeled' | 'cross-section' | 'flowchart' | 'comparison' | 'circuit' | 'cycle';
  language: string;
}

export interface DiagramResponse {
  imageUrl: string;
  caption: string;
  labels: string[];
  generationTime: number;
  cached: boolean;
}

const subjectInstructions: Record<string, string> = {
  biology: `Create a detailed biological diagram with:
- Accurate anatomical structures matching NCERT/textbook style
- Clear labeling of ALL parts with arrows pointing to each component
- Textbook-style coloring (soft, educational colors - not cartoon)
- Cross-section view if showing internal structure
- Clean white or light background
- Professional medical/scientific illustration style`,

  physics: `Create a physics diagram with:
- Clear circuit symbols following standard notation (if electrical)
- Force arrows with labels and direction indicators (if mechanics)
- Wave patterns with labeled wavelength, amplitude (if optics/sound)
- Clean geometric lines and accurate proportions
- SI units where applicable
- Ray diagrams for optics with proper angle labeling`,

  chemistry: `Create a chemistry diagram with:
- Accurate molecular structures with proper bond angles
- Electron shell diagrams with correct electron placement (if atomic)
- Clear bond representations (single, double, triple bonds)
- Proper orbital shapes and electron cloud visualization
- Standard chemistry notation and symbols
- Color-coded atoms following CPK convention where applicable`,

  environmental: `Create an environmental science diagram with:
- Ecosystem components clearly labeled
- Flow arrows showing energy/matter transfer
- Biodiversity and organism relationships
- Natural cycles (water, carbon, nitrogen) with clear stages
- Human impact indicators where relevant
- Landscape perspective with proper scale`,

  science: `Create a clear educational science diagram with:
- Accurate scientific structures and processes
- Clear labeling of all important parts
- Arrows showing direction of flow or process
- Professional textbook illustration style
- Suitable for classroom teaching
- White or light background for clarity`
};

export function buildEducationalPrompt(
  topic: string,
  subject: string,
  gradeLevel: string,
  style: string,
  language: string
): string {
  const subjectKey = subject.toLowerCase() as keyof typeof subjectInstructions;
  const instructions = subjectInstructions[subjectKey] || subjectInstructions.science;

  return `You are an expert educational illustrator creating textbook-quality diagrams for Indian school students.

TOPIC: ${topic}
SUBJECT: ${subject.toUpperCase()}
GRADE LEVEL: ${gradeLevel}
STYLE: ${style}
LANGUAGE FOR LABELS: ${language}

${instructions}

CRITICAL STYLE REQUIREMENTS:
- Professional textbook illustration style (like NCERT books)
- High contrast for classroom projection and printing
- White or light cream background (NO dark backgrounds)
- Clear, readable labels in ${language} (use English for scientific terms if needed)
- Title at the TOP of the diagram in bold
- Neat arrows pointing to labeled parts
- NO clipart, cartoon, or childish style
- NO 3D rendering or photorealistic style
- Clean, educational 2D illustration
- Suitable for ${gradeLevel} students in India
- Match the style students see in their textbooks

DIAGRAM COMPOSITION:
- Single, focused diagram (not multiple panels)
- Centered composition with good margins
- Labels positioned outside the main diagram
- Arrow lines should not overlap
- Text should be large enough to read when projected

Generate a single, clear educational diagram that matches Indian textbook quality.`;
}

export function extractLabels(caption: string | null): string[] {
  if (!caption) return [];
  
  // Extract labeled parts from caption
  const labelPatterns = [
    /(?:labeled|parts|components|shows|includes|contains|features)[:\s]+([^.]+)/gi,
    /(?:key parts|main parts|important parts)[:\s]+([^.]+)/gi,
    /(?:\d+\.\s*)([^,.\n]+)/g
  ];
  
  const labels: string[] = [];
  
  for (const pattern of labelPatterns) {
    const matches = caption.matchAll(pattern);
    for (const match of matches) {
      const parts = match[1].split(/,\s*|and\s*|;\s*/);
      labels.push(...parts.filter(Boolean).map(p => p.trim()));
    }
  }
  
  return [...new Set(labels)].slice(0, 10); // Deduplicate and limit
}

export async function createTopicHash(topic: string, subject: string, gradeLevel: string): Promise<string> {
  const input = `${topic}-${subject}-${gradeLevel}`.toLowerCase().trim();
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
