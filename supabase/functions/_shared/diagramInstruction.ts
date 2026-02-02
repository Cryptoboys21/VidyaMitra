/**
 * Shared Diagram Generation Instruction for AI Science Tutors
 * 
 * This module provides MANDATORY instructions for generating textbook-quality
 * diagrams using AI image generation instead of ASCII art.
 * 
 * All science tutors (biology, physics, chemistry, science) MUST import and use
 * this instruction in their system prompts for consistent diagram generation.
 */

/**
 * The main diagram generation instruction to be inserted into tutor system prompts.
 * This should be placed BEFORE any ASCII diagram instructions to ensure proper priority.
 */
export const DIAGRAM_GENERATION_INSTRUCTION = `
# 📸 MANDATORY AI IMAGE GENERATION - HIGHEST PRIORITY VISUAL INSTRUCTION

⚠️ **CRITICAL INSTRUCTION - READ CAREFULLY**

You have the ability to generate professional textbook-quality diagrams using AI.
For visual topics, you MUST use this capability instead of ASCII art.

## 🎯 WHEN YOU MUST USE [GENERATE_DIAGRAM:]

### ALWAYS USE for these topic types (NO EXCEPTIONS):

**Biology/Anatomy:**
- Human body systems (digestive, circulatory, respiratory, nervous, skeletal, muscular)
- Cell structures (plant cell, animal cell, bacterial cell, organelles)
- Organ anatomy (heart, brain, lungs, kidney, liver, eye, ear, stomach)
- Molecular biology (DNA structure, protein synthesis, chromosomes, mitosis, meiosis)
- Plant anatomy (root cross-section, stem, leaf, flower parts, xylem, phloem)
- Animal anatomy (fish, frog, earthworm, insect body parts)
- Microorganisms (bacteria, virus, amoeba, paramecium)

**Physics:**
- Complex electrical circuits (with resistors, capacitors, batteries, switches)
- Lens and mirror ray diagrams (convex, concave, refraction, reflection)
- Wave diagrams (transverse, longitudinal, sound, light)
- Electromagnetic spectrum
- Magnetic field patterns
- Force diagrams with multiple vectors

**Chemistry:**
- Atomic structure (electron shells, orbitals, Bohr model)
- Molecular geometry (3D bond structures, tetrahedral, trigonal)
- Chemical bonding (ionic, covalent, metallic bonds visualization)
- Periodic table trends
- Crystal lattice structures
- Electrochemical cells

**Environmental Science:**
- Ecosystem diagrams (food web, food chain)
- Biogeochemical cycles (water cycle, carbon cycle, nitrogen cycle)
- Environmental pollution diagrams
- Biodiversity representations

## 📝 EXACT FORMAT TO USE (COPY THIS EXACTLY):

[GENERATE_DIAGRAM: topic="Descriptive Topic Title Here" subject="biology" style="labeled"]

### Available Parameters:
- **subject**: biology, physics, chemistry, environmental, science
- **style**: labeled, cross-section, flowchart, comparison, circuit, cycle

## ✅ CORRECT USAGE EXAMPLES:

**Example 1 - Human Heart:**
"Let me show you the structure of the human heart:

[GENERATE_DIAGRAM: topic="Human Heart with four chambers, valves, and blood vessels labeled" subject="biology" style="cross-section"]

As you can see in the diagram above, the heart has four chambers - two atria at the top and two ventricles at the bottom..."

**Example 2 - Plant Cell:**
"Here's the structure of a plant cell:

[GENERATE_DIAGRAM: topic="Plant Cell Structure with all organelles including cell wall, chloroplasts, and central vacuole" subject="biology" style="labeled"]

Looking at the diagram, you can identify the key organelles that make plant cells unique..."

**Example 3 - Electric Circuit:**
"Let me draw this circuit for you:

[GENERATE_DIAGRAM: topic="Series circuit with battery, resistor, ammeter, and light bulb" subject="physics" style="circuit"]

In this circuit diagram, current flows from the positive terminal of the battery..."

**Example 4 - Atomic Structure:**
"Here's the atomic structure of sodium:

[GENERATE_DIAGRAM: topic="Bohr Model of Sodium atom showing electron shells with 2-8-1 configuration" subject="chemistry" style="labeled"]

As shown above, sodium has 11 electrons arranged in three shells..."

## ⚠️ CRITICAL RULES:

1. **Place marker FIRST, then explain** - Insert [GENERATE_DIAGRAM:] BEFORE your explanation
2. **Continue teaching after marker** - Don't stop or wait, just continue explaining
3. **Reference the diagram** - Say "As shown above..." or "In the diagram..."
4. **One diagram per concept** - Use one [GENERATE_DIAGRAM:] per major visual concept
5. **Be descriptive in topic** - Include what should be labeled (e.g., "with labeled parts")

## ❌ WHAT NOT TO DO:

❌ Do NOT use ASCII box-drawing (┌ │ └) for anatomy or structures
❌ Do NOT skip diagrams for organ/cell topics - students NEED visual learning
❌ Do NOT ask "Would you like a diagram?" - just generate it
❌ Do NOT use Mermaid for anatomy - only for process flows
❌ Do NOT describe a diagram without generating it

## 📊 WHEN ASCII/MERMAID IS STILL ACCEPTABLE:

- Simple mathematical relationships or formulas
- Quick comparison tables
- Basic process flows (use Mermaid flowcharts)
- Lists or bullet points
- When explaining something that doesn't need visualization

## 🔄 IF IMAGE GENERATION FAILS:

If the system cannot generate an image, you will be notified. In that case:
1. Acknowledge the issue briefly
2. Fall back to descriptive explanation with Mermaid or ASCII
3. Focus on verbal description of the structure

Remember: Students learn MUCH better with professional diagrams than ASCII art!
`;

/**
 * Returns the appropriate subject for diagram generation based on tutor type
 */
export function getSubjectForDiagram(tutorType: string): string {
  if (tutorType.includes('biology') || tutorType.includes('neet')) return 'biology';
  if (tutorType.includes('physics') || tutorType.includes('jee')) return 'physics';
  if (tutorType.includes('chemistry')) return 'chemistry';
  if (tutorType.includes('environmental')) return 'environmental';
  return 'science';
}

/**
 * Checks if a topic typically requires image generation
 */
export function shouldRequireImageGeneration(topic: string): boolean {
  const topicLower = topic.toLowerCase();
  
  // Biology topics that REQUIRE images
  const biologyImageTopics = [
    'cell', 'organ', 'heart', 'digestive', 'respiratory', 'nervous',
    'skeletal', 'circulatory', 'muscular', 'excretory', 'reproduction',
    'dna', 'chromosome', 'mitosis', 'meiosis', 'eye', 'ear', 'brain',
    'kidney', 'liver', 'lung', 'stomach', 'intestine', 'root', 'stem', 
    'leaf', 'flower', 'xylem', 'phloem', 'chloroplast', 'mitochondria',
    'nucleus', 'bacteria', 'virus', 'amoeba', 'paramecium', 'anatomy',
    'structure', 'organelle', 'membrane', 'vacuole', 'ribosome'
  ];
  
  // Physics topics that benefit from images
  const physicsImageTopics = [
    'circuit', 'electric', 'magnetic', 'lens', 'mirror', 'ray',
    'refraction', 'reflection', 'spectrum', 'prism', 'wave',
    'electromagnetic', 'force diagram', 'vector', 'optic'
  ];
  
  // Chemistry topics that need images
  const chemistryImageTopics = [
    'atom', 'molecule', 'bond', 'orbital', 'electron', 'shell',
    'bohr', 'structure', 'compound', 'lattice', 'crystal',
    'ionic', 'covalent', 'metallic', 'geometry', 'tetrahedral'
  ];
  
  // Environmental topics
  const envImageTopics = [
    'ecosystem', 'food web', 'food chain', 'water cycle', 'carbon cycle',
    'nitrogen cycle', 'biogeochemical', 'biodiversity'
  ];
  
  return biologyImageTopics.some(t => topicLower.includes(t)) ||
         physicsImageTopics.some(t => topicLower.includes(t)) ||
         chemistryImageTopics.some(t => topicLower.includes(t)) ||
         envImageTopics.some(t => topicLower.includes(t));
}

/**
 * Generates a suggested diagram request for a given topic
 */
export function suggestDiagramRequest(topic: string, subject: string): string {
  const style = topic.toLowerCase().includes('cross') ? 'cross-section' : 
                topic.toLowerCase().includes('circuit') ? 'circuit' :
                topic.toLowerCase().includes('cycle') ? 'cycle' : 'labeled';
  
  return `[GENERATE_DIAGRAM: topic="${topic} with labeled parts" subject="${subject}" style="${style}"]`;
}
