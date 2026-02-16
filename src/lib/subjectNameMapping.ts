/**
 * Maps internal tutor type names to human-readable subject names
 * Used for consistent subject naming across analytics and progress tracking
 */

/**
 * Canonical list of display-friendly subject names for dropdowns
 */
export const DISPLAY_SUBJECTS = [
  'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology',
  'English', 'Hindi', 'History', 'Geography', 'Economics',
  'Computer Science', 'Accountancy', 'Business Studies',
  'Social Science', 'Environmental Studies', 'General Knowledge',
  'Art Concepts', 'Taxation', 'Financial Accounting',
];

const SUBJECT_MAP: Record<string, string> = {
  'tutor-math': 'Mathematics',
  'tutor-science': 'Science',
  'tutor-physics': 'Physics',
  'tutor-chemistry': 'Chemistry',
  'tutor-biology': 'Biology',
  'tutor-english': 'English',
  'tutor-hindi': 'Hindi',
  'tutor-history': 'History',
  'tutor-geography': 'Geography',
  'tutor-economics': 'Economics',
  'tutor-computer-science': 'Computer Science',
  'tutor-accountancy': 'Accountancy',
  'tutor-business-studies': 'Business Studies',
  'tutor-social-science': 'Social Science',
  'tutor-environmental-studies': 'Environmental Studies',
  'tutor-general-knowledge': 'General Knowledge',
  'tutor-jee-math': 'JEE Mathematics',
  'tutor-neet-biology': 'NEET Biology',
  'tutor-cat': 'CAT Preparation',
  'tutor-cfa': 'CFA Preparation',
  'tutor-cma': 'CMA Preparation',
  'tutor-company-secretary': 'Company Secretary',
  'tutor-financial-accounting': 'Financial Accounting',
  'tutor-taxation': 'Taxation',
  'tutor-data-structures': 'Data Structures',
  'tutor-operating-systems': 'Operating Systems',
  'tutor-anatomy': 'Anatomy',
  'tutor-pharmacology': 'Pharmacology',
  'tutor-art-concepts': 'Art Concepts',
  'tutor-upsc-polity': 'UPSC Polity',
  'tutor-upsc-history': 'UPSC History',
  'tutor-upsc-geography': 'UPSC Geography',
  'tutor-upsc-economy': 'UPSC Economy',
  'tutor-upsc-environment': 'UPSC Environment',
  'tutor-upsc-ethics': 'UPSC Ethics',
  'tutor-upsc-science-tech': 'UPSC Science & Technology',
  'tutor-mpsc-polity': 'MPSC Polity',
  'tutor-mpsc-history': 'MPSC History',
  'tutor-mpsc-geography': 'MPSC Geography',
  'tutor-mpsc-economy': 'MPSC Economy',
  'tutor-mpsc-marathi': 'MPSC Marathi',
};

/**
 * Converts an internal tutor type (e.g., "tutor-math") to a display-friendly subject name (e.g., "Mathematics")
 */
export function mapTutorTypeToSubject(tutorType: string): string {
  // Check if we have a direct mapping
  if (SUBJECT_MAP[tutorType]) {
    return SUBJECT_MAP[tutorType];
  }
  
  // Fallback: Clean up the name by removing "tutor-" prefix and capitalizing
  const cleanName = tutorType
    .replace(/^tutor-/, '')
    .replace(/-/g, ' ');
  
  // Capitalize first letter of each word
  return cleanName
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Cleans up a subject name for display (handles both old and new formats)
 * Used for displaying subject names in analytics that may have been stored with old format
 */
export function cleanSubjectNameForDisplay(subject: string): string {
  // If it's already a clean name (doesn't start with "tutor-"), return as is
  if (!subject.startsWith('tutor-')) {
    return subject;
  }
  
  // Otherwise, map it
  return mapTutorTypeToSubject(subject);
}
