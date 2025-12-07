/**
 * Centralized data for all Indian State Boards of Education
 * Includes all 28 States and 8 Union Territories
 */

export interface StateBoard {
  name: string;
  code: string;
  boardName: string;
  officialName: string;
  aliases?: string[];
  note?: string;
  region: 'North' | 'South' | 'East' | 'West' | 'Northeast' | 'Central' | 'UT';
}

// All 28 Indian States with their official education boards
export const INDIAN_STATES: StateBoard[] = [
  // North India
  { name: 'Haryana', code: 'HR', boardName: 'Haryana Board', officialName: 'HBSE', region: 'North' },
  { name: 'Himachal Pradesh', code: 'HP', boardName: 'Himachal Pradesh Board', officialName: 'HPBOSE', region: 'North' },
  { name: 'Punjab', code: 'PB', boardName: 'Punjab Board', officialName: 'PSEB', region: 'North' },
  { name: 'Rajasthan', code: 'RJ', boardName: 'Rajasthan Board', officialName: 'RBSE', aliases: ['BSER'], region: 'North' },
  { name: 'Uttarakhand', code: 'UK', boardName: 'Uttarakhand Board', officialName: 'UBSE', aliases: ['UKBSE'], region: 'North' },
  { name: 'Uttar Pradesh', code: 'UP', boardName: 'UP Board', officialName: 'UPMSP', region: 'North' },
  
  // South India
  { name: 'Andhra Pradesh', code: 'AP', boardName: 'Andhra Pradesh Board', officialName: 'BSEAP', aliases: ['AP SSC'], region: 'South' },
  { name: 'Karnataka', code: 'KA', boardName: 'Karnataka Board', officialName: 'KSEEB', aliases: ['Karnataka SSLC'], region: 'South' },
  { name: 'Kerala', code: 'KL', boardName: 'Kerala Board', officialName: 'KBPE', aliases: ['Kerala SSLC'], region: 'South' },
  { name: 'Tamil Nadu', code: 'TN', boardName: 'Tamil Nadu Board', officialName: 'TNBSE', aliases: ['TN SSLC', 'DGE TN'], region: 'South' },
  { name: 'Telangana', code: 'TS', boardName: 'Telangana Board', officialName: 'TSBIE', aliases: ['TS SSC', 'BSETS'], region: 'South' },
  
  // East India
  { name: 'Bihar', code: 'BR', boardName: 'Bihar Board', officialName: 'BSEB', region: 'East' },
  { name: 'Jharkhand', code: 'JH', boardName: 'Jharkhand Board', officialName: 'JAC', aliases: ['JACE'], region: 'East' },
  { name: 'Odisha', code: 'OD', boardName: 'Odisha Board', officialName: 'BSE Odisha', aliases: ['CHSE Odisha'], region: 'East' },
  { name: 'West Bengal', code: 'WB', boardName: 'West Bengal Board', officialName: 'WBBSE', aliases: ['WBCHSE', 'Madhyamik'], region: 'East' },
  
  // West India
  { name: 'Goa', code: 'GA', boardName: 'Goa Board', officialName: 'GBSHSE', region: 'West' },
  { name: 'Gujarat', code: 'GJ', boardName: 'Gujarat Board', officialName: 'GSEB', region: 'West' },
  { name: 'Maharashtra', code: 'MH', boardName: 'Maharashtra Board', officialName: 'MSBSHSE', aliases: ['SSC Board', 'HSC Board', 'Maharashtra SSC'], region: 'West' },
  
  // Central India
  { name: 'Chhattisgarh', code: 'CG', boardName: 'Chhattisgarh Board', officialName: 'CGBSE', region: 'Central' },
  { name: 'Madhya Pradesh', code: 'MP', boardName: 'MP Board', officialName: 'MPBSE', region: 'Central' },
  
  // Northeast India
  { name: 'Arunachal Pradesh', code: 'AR', boardName: 'Arunachal Pradesh Board', officialName: 'DSEAP', region: 'Northeast' },
  { name: 'Assam', code: 'AS', boardName: 'Assam Board', officialName: 'SEBA', aliases: ['AHSEC'], region: 'Northeast' },
  { name: 'Manipur', code: 'MN', boardName: 'Manipur Board', officialName: 'BOSEM', aliases: ['COHSEM'], region: 'Northeast' },
  { name: 'Meghalaya', code: 'ML', boardName: 'Meghalaya Board', officialName: 'MBOSE', region: 'Northeast' },
  { name: 'Mizoram', code: 'MZ', boardName: 'Mizoram Board', officialName: 'MBSE', region: 'Northeast' },
  { name: 'Nagaland', code: 'NL', boardName: 'Nagaland Board', officialName: 'NBSE', region: 'Northeast' },
  { name: 'Sikkim', code: 'SK', boardName: 'Sikkim Board', officialName: 'SBSE', region: 'Northeast' },
  { name: 'Tripura', code: 'TR', boardName: 'Tripura Board', officialName: 'TBSE', region: 'Northeast' },
];

// All 8 Union Territories
export const UNION_TERRITORIES: StateBoard[] = [
  { name: 'Andaman & Nicobar Islands', code: 'AN', boardName: 'CBSE', officialName: 'CBSE', note: 'Follows CBSE curriculum', region: 'UT' },
  { name: 'Chandigarh', code: 'CH', boardName: 'CBSE', officialName: 'CBSE', note: 'Follows CBSE curriculum', region: 'UT' },
  { name: 'Dadra & Nagar Haveli and Daman & Diu', code: 'DD', boardName: 'Gujarat Board', officialName: 'GSEB', note: 'Follows Gujarat curriculum', region: 'UT' },
  { name: 'Delhi', code: 'DL', boardName: 'Delhi Board', officialName: 'CBSE', aliases: ['DOE Delhi'], note: 'Mostly CBSE schools', region: 'UT' },
  { name: 'Jammu & Kashmir', code: 'JK', boardName: 'J&K Board', officialName: 'JKBOSE', region: 'UT' },
  { name: 'Ladakh', code: 'LA', boardName: 'Ladakh Board', officialName: 'JKBOSE', note: 'Follows JKBOSE curriculum', region: 'UT' },
  { name: 'Lakshadweep', code: 'LD', boardName: 'Kerala Board', officialName: 'KBPE', note: 'Follows Kerala curriculum', region: 'UT' },
  { name: 'Puducherry', code: 'PY', boardName: 'Puducherry Board', officialName: 'DGE Puducherry', note: 'Own board + CBSE schools', region: 'UT' },
];

// Combined list of all states and UTs
export const INDIAN_STATES_AND_UTS: StateBoard[] = [...INDIAN_STATES, ...UNION_TERRITORIES];

// National-level boards (not state-specific)
export const NATIONAL_BOARDS = [
  { name: 'CBSE', fullName: 'Central Board of Secondary Education', description: 'National board recognized across India' },
  { name: 'ICSE', fullName: 'Indian Certificate of Secondary Education', description: 'Council for the Indian School Certificate Examinations' },
  { name: 'IB', fullName: 'International Baccalaureate', description: 'International curriculum' },
  { name: 'Cambridge', fullName: 'Cambridge International', description: 'Cambridge Assessment International Education' },
  { name: 'NIOS', fullName: 'National Institute of Open Schooling', description: 'Open schooling system' },
];

// All curriculum types for dropdowns
export const ALL_CURRICULUM_TYPES = [
  'CBSE',
  'ICSE',
  'IB',
  'Cambridge',
  'NIOS',
  'State Board', // Generic option that requires state selection
];

/**
 * Get the official board name from state name
 * @param stateName - Name of the state (e.g., "Maharashtra")
 * @returns Board name (e.g., "Maharashtra Board")
 */
export function getStateBoardName(stateName: string): string {
  const state = INDIAN_STATES_AND_UTS.find(
    s => s.name.toLowerCase() === stateName.toLowerCase()
  );
  return state?.boardName || `${stateName} Board`;
}

/**
 * Get state info by board name or alias
 * @param boardName - Name of the board (e.g., "Maharashtra Board" or "SSC Board")
 * @returns StateBoard object or undefined
 */
export function getStateByBoardName(boardName: string): StateBoard | undefined {
  const normalizedName = boardName.toLowerCase().trim();
  
  return INDIAN_STATES_AND_UTS.find(state => {
    // Check main board name
    if (state.boardName.toLowerCase() === normalizedName) return true;
    
    // Check aliases
    if (state.aliases?.some(alias => alias.toLowerCase() === normalizedName)) return true;
    
    // Check if it contains the state name
    if (normalizedName.includes(state.name.toLowerCase())) return true;
    
    return false;
  });
}

/**
 * Get state info by state name
 * @param stateName - Name of the state (e.g., "Maharashtra")
 * @returns StateBoard object or undefined
 */
export function getStateByName(stateName: string): StateBoard | undefined {
  return INDIAN_STATES_AND_UTS.find(
    s => s.name.toLowerCase() === stateName.toLowerCase()
  );
}

/**
 * Get the official abbreviation for a board
 * @param boardName - Name of the board or state
 * @returns Official abbreviation (e.g., "MSBSHSE" for Maharashtra)
 */
export function getOfficialBoardName(boardName: string): string {
  const state = getStateByBoardName(boardName);
  return state?.officialName || boardName;
}

/**
 * Get all unique state board names for dropdown
 * @returns Array of board names
 */
export function getAllStateBoards(): string[] {
  return INDIAN_STATES.map(state => state.boardName);
}

/**
 * Get states grouped by region
 * @returns Object with regions as keys and state arrays as values
 */
export function getStatesGroupedByRegion(): Record<string, StateBoard[]> {
  const grouped: Record<string, StateBoard[]> = {
    'North India': [],
    'South India': [],
    'East India': [],
    'West India': [],
    'Central India': [],
    'Northeast India': [],
    'Union Territories': [],
  };
  
  INDIAN_STATES_AND_UTS.forEach(state => {
    switch (state.region) {
      case 'North':
        grouped['North India'].push(state);
        break;
      case 'South':
        grouped['South India'].push(state);
        break;
      case 'East':
        grouped['East India'].push(state);
        break;
      case 'West':
        grouped['West India'].push(state);
        break;
      case 'Central':
        grouped['Central India'].push(state);
        break;
      case 'Northeast':
        grouped['Northeast India'].push(state);
        break;
      case 'UT':
        grouped['Union Territories'].push(state);
        break;
    }
  });
  
  return grouped;
}

/**
 * Check if a curriculum type is a state board
 * @param curriculumType - Curriculum type string
 * @returns boolean
 */
export function isStateBoard(curriculumType: string): boolean {
  if (!curriculumType) return false;
  
  const nationalBoards = ['CBSE', 'ICSE', 'IB', 'Cambridge', 'NIOS'];
  if (nationalBoards.includes(curriculumType)) return false;
  
  // Check if it matches any state board
  if (curriculumType === 'State Board') return true;
  if (curriculumType.includes('Board')) return true;
  
  return INDIAN_STATES_AND_UTS.some(state => 
    state.boardName.toLowerCase() === curriculumType.toLowerCase() ||
    state.aliases?.some(alias => alias.toLowerCase() === curriculumType.toLowerCase())
  );
}

/**
 * Get display name for curriculum with state info
 * @param curriculumType - Curriculum type
 * @param state - State name (optional)
 * @returns Formatted display string
 */
export function getCurriculumDisplayName(curriculumType: string, state?: string): string {
  if (!curriculumType) return 'Not specified';
  
  if (curriculumType === 'State Board' && state) {
    const stateInfo = getStateByName(state);
    return stateInfo ? `${stateInfo.boardName} (${stateInfo.officialName})` : `${state} Board`;
  }
  
  const stateInfo = getStateByBoardName(curriculumType);
  if (stateInfo) {
    return `${stateInfo.boardName} (${stateInfo.officialName})`;
  }
  
  return curriculumType;
}

/**
 * Search states by name, code, or board name
 * @param query - Search query
 * @returns Array of matching states
 */
export function searchStates(query: string): StateBoard[] {
  if (!query || query.trim() === '') {
    return INDIAN_STATES_AND_UTS;
  }
  
  const normalizedQuery = query.toLowerCase().trim();
  
  return INDIAN_STATES_AND_UTS.filter(state => {
    return (
      state.name.toLowerCase().includes(normalizedQuery) ||
      state.code.toLowerCase() === normalizedQuery ||
      state.boardName.toLowerCase().includes(normalizedQuery) ||
      state.officialName.toLowerCase().includes(normalizedQuery) ||
      state.aliases?.some(alias => alias.toLowerCase().includes(normalizedQuery))
    );
  });
}
