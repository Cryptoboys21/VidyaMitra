/**
 * Math Subject Detection Utility
 * Determines if a subject requires the math keyboard toolbar
 */

const MATH_SUBJECTS = [
  // Core math subjects
  'math', 'mathematics', 'maths',
  'jee math', 'jee-math', 'jee-maths',
  'algebra', 'geometry', 'calculus', 'trigonometry', 'statistics',
  
  // Science subjects that use math (including combined Science)
  'physics',
  'chemistry',
  'science', 'general science', 'integrated science', 'natural science',
  
  // Commerce/Finance subjects
  'accountancy', 'accounting', 'accounts',
  'financial accounting', 'financial-accounting',
  'taxation', 'tax',
  'economics', 'economy',
  'business studies',
  'cma', 'cfa', 'cat',
  'company secretary',
  
  // Technical subjects
  'data structures', 'data-structures',
  'computer science', 'computer-science',
  'operating systems',
  
  // Competitive exams with quantitative sections
  'neet', 'jee', 'upsc-economy', 'upsc economy',
  'mpsc-economy', 'mpsc economy',
  
  // Pharmacology (has dosage calculations)
  'pharmacology',
];

/**
 * Check if a subject requires the math keyboard
 * @param subject - The subject name to check
 * @returns boolean - true if math keyboard should be shown
 */
export function requiresMathKeyboard(subject: string): boolean {
  if (!subject) return false;
  
  const normalizedSubject = subject.toLowerCase().trim();
  
  return MATH_SUBJECTS.some(mathSubject => 
    normalizedSubject.includes(mathSubject) || 
    mathSubject.includes(normalizedSubject)
  );
}

/**
 * Get the tutor type without the 'tutor-' prefix
 * @param tutorType - The full tutor type (e.g., 'tutor-math')
 * @returns string - The subject name (e.g., 'math')
 */
export function extractSubjectFromTutorType(tutorType: string): string {
  if (!tutorType) return '';
  return tutorType.replace(/^tutor-/, '').replace(/-/g, ' ').trim();
}

/**
 * Check if a tutor type requires the math keyboard
 * @param tutorType - The tutor type (e.g., 'tutor-physics')
 * @returns boolean - true if math keyboard should be shown
 */
export function tutorRequiresMathKeyboard(tutorType: string): boolean {
  const subject = extractSubjectFromTutorType(tutorType);
  return requiresMathKeyboard(subject);
}
