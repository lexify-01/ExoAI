import type { QueryFilter } from '../types';

export interface QueryIntent {
  type: 'specific_planet' | 'filter_search' | 'comparison' | 'statistical' | 'educational' | 'ambiguous';
  confidence: number;
  extractedInfo?: {
    planetName?: string;
    filters?: Partial<QueryFilter>;
    comparison?: [string, string];
    topic?: string;
  };
  clarificationNeeded?: string;
  suggestions?: string[];
}

const SYNONYM_MAP: Record<string, string[]> = {
  'earth-sized': ['terrestrial', 'rocky', 'earth-like size', 'earth size', 'similar to earth', 'earth dimensions'],
  'super-earth': ['super earth', 'large terrestrial', 'massive earth', 'big rocky'],
  'jupiter': ['gas giant', 'jovian', 'jupiter-like', 'jupiter sized', 'giant planet'],
  'hot jupiter': ['hot gas giant', 'roaster', 'close-in giant', 'scorched jupiter'],
  'habitable': ['goldilocks', 'life-supporting', 'potentially habitable', 'in habitable zone', 'livable'],
  'confirmed': ['verified', 'validated', 'proven', 'established'],
  'candidate': ['potential', 'possible', 'suspected', 'unconfirmed'],
  'nearby': ['close', 'near', 'closest', 'neighboring', 'proximate'],
  'distant': ['far', 'remote', 'faraway', 'far away'],
  'small': ['tiny', 'little', 'compact', 'mini', 'miniature'],
  'large': ['big', 'huge', 'massive', 'giant', 'enormous'],
  'hot': ['warm', 'scorching', 'heated', 'high temperature'],
  'cold': ['cool', 'frigid', 'frozen', 'icy', 'chilly'],
  'orbit': ['revolution', 'circular path', 'orbital path', 'revolve'],
  'period': ['orbital period', 'year', 'revolution time', 'cycle'],
  'radius': ['size', 'diameter', 'width', 'dimensions'],
  'distance': ['light years', 'parsecs', 'ly', 'pc', 'how far'],
  'kepler': ['kepler mission', 'kepler telescope', 'kepler space telescope'],
  'tess': ['tess mission', 'tess satellite', 'transiting exoplanet survey'],
  'k2': ['k2 mission', 'kepler k2', 'k2 campaign']
};

function normalizeSynonyms(query: string): string {
  let normalized = query.toLowerCase();

  for (const [standard, synonyms] of Object.entries(SYNONYM_MAP)) {
    for (const synonym of synonyms) {
      const regex = new RegExp(`\\b${synonym}\\b`, 'gi');
      normalized = normalized.replace(regex, standard);
    }
  }

  return normalized;
}

export function analyzeQueryIntent(query: string): QueryIntent {
  const normalizedQuery = normalizeSynonyms(query);
  const lowercaseQuery = normalizedQuery.toLowerCase();
  const words = lowercaseQuery.split(/\s+/);

  // Too short or vague
  if (words.length <= 2 && !hasCapitalizedPlanetName(query)) {
    return {
      type: 'ambiguous',
      confidence: 0.2,
      clarificationNeeded: "I'd like to help! Could you be more specific? Here are some things I can do:",
      suggestions: [
        'Search for specific planets (e.g., "Tell me about Kepler-22 b")',
        'Find planets by characteristics (e.g., "Show me Earth-sized planets")',
        'Compare two planets (e.g., "Compare Kepler-22 b and TOI-700 d")',
        'Explain terms (e.g., "What is transit depth?")',
        'Get statistics (e.g., "How many confirmed planets do we have?")'
      ]
    };
  }

  // Educational/definitional questions
  if (isEducationalQuery(lowercaseQuery)) {
    return {
      type: 'educational',
      confidence: 0.9,
      extractedInfo: {
        topic: extractEducationalTopic(lowercaseQuery)
      }
    };
  }

  // Comparison intent
  if (lowercaseQuery.includes('compare') || lowercaseQuery.includes(' vs ') || lowercaseQuery.includes('versus') || lowercaseQuery.includes('difference between')) {
    const planets = extractPlanetNames(query);
    if (planets.length >= 2) {
      return {
        type: 'comparison',
        confidence: 0.95,
        extractedInfo: {
          comparison: [planets[0], planets[1]]
        }
      };
    } else {
      return {
        type: 'ambiguous',
        confidence: 0.3,
        clarificationNeeded: 'I can compare two planets for you! Which two planets would you like to compare?',
        suggestions: [
          'Compare Kepler-22 b and TOI-700 d',
          'Compare Earth-sized planets from Kepler and TESS',
          'Show differences between hot Jupiters and super-Earths'
        ]
      };
    }
  }

  // Specific planet search
  const planetName = extractPlanetName(query);
  if (planetName && planetName.length > 2) {
    return {
      type: 'specific_planet',
      confidence: 0.85,
      extractedInfo: {
        planetName
      }
    };
  }

  // Statistical queries
  if (isStatisticalQuery(lowercaseQuery)) {
    return {
      type: 'statistical',
      confidence: 0.9,
      extractedInfo: {
        filters: parseImpliedFilters(lowercaseQuery)
      }
    };
  }

  // Filter-based search
  const filters = parseSmartFilters(lowercaseQuery);
  if (Object.keys(filters).length > 0) {
    return {
      type: 'filter_search',
      confidence: 0.8,
      extractedInfo: {
        filters
      }
    };
  }

  // Ambiguous - need clarification
  return {
    type: 'ambiguous',
    confidence: 0.4,
    clarificationNeeded: `I'm not quite sure what you're looking for. Are you trying to:`,
    suggestions: [
      'Find information about a specific exoplanet?',
      'Search for planets with certain characteristics?',
      'Learn about exoplanet science concepts?',
      'Get statistics about our exoplanet database?'
    ]
  };
}

function hasCapitalizedPlanetName(query: string): boolean {
  return /[A-Z][a-z]*[-\s]\d+/.test(query);
}

function isEducationalQuery(query: string): boolean {
  const educationalKeywords = [
    'what is', 'what are', 'explain', 'define', 'how does', 'how do',
    'why is', 'why are', 'tell me about the concept', 'what does it mean',
    'tell me about', 'can you explain', 'help me understand'
  ];

  const hasMissionQuery = query.includes('kepler mission') ||
                           query.includes('tess mission') ||
                           query.includes('k2 mission') ||
                           query.includes('neossat mission') ||
                           (query.includes('tell me about') && (query.includes('kepler') || query.includes('tess') || query.includes('k2')));

  if (hasMissionQuery) {
    return true;
  }

  return educationalKeywords.some(keyword => query.includes(keyword)) &&
         !query.includes('about kepler-') &&
         !query.includes('about tess-') &&
         !query.includes('about toi-');
}

function extractEducationalTopic(query: string): string {
  const missionTopics = [
    { keywords: ['kepler mission', 'about kepler', 'kepler telescope'], topic: 'kepler_mission' },
    { keywords: ['tess mission', 'about tess', 'tess satellite'], topic: 'tess_mission' },
    { keywords: ['k2 mission', 'about k2', 'kepler k2'], topic: 'k2_mission' },
    { keywords: ['neossat mission', 'about neossat', 'neossat satellite'], topic: 'neossat_mission' },
    { keywords: ['compare kepler', 'kepler vs', 'difference between kepler'], topic: 'mission_comparison' }
  ];

  for (const { keywords, topic } of missionTopics) {
    if (keywords.some(kw => query.includes(kw))) {
      return topic;
    }
  }

  const topics = [
    'exoplanet', 'period', 'radius', 'transit', 'snr', 'disposition',
    'insolation', 'equilibrium temperature', 'habitable zone',
    'false positive', 'candidate', 'confirmed', 'detection method',
    'transit method', 'radial velocity', 'hot jupiter', 'super earth',
    'planet', 'telescope', 'star', 'orbit', 'atmosphere', 'lightyear',
    'parsec', 'nasa', 'space', 'galaxy', 'universe'
  ];

  for (const topic of topics) {
    if (query.includes(topic)) {
      return topic;
    }
  }

  return 'general_space';
}

function isStatisticalQuery(query: string): boolean {
  const statisticalKeywords = [
    'how many', 'count', 'total', 'number of', 'statistics',
    'show me all', 'list all', 'what are all', 'give me all'
  ];
  return statisticalKeywords.some(keyword => query.includes(keyword));
}

function extractPlanetNames(query: string): string[] {
  // Match patterns like "Kepler-22 b", "TOI-700 d", "EPIC 201367065"
  const patterns = [
    /\b(Kepler[-\s]\d+[\s]?[a-z]?)\b/gi,
    /\b(TOI[-\s]\d+[\s]?[a-z]?)\b/gi,
    /\b(K2[-\s]\d+[\s]?[a-z]?)\b/gi,
    /\b(EPIC\s+\d+[\s]?[a-z]?)\b/gi,
    /\b(KOI[-\s]\d+\.?\d*)\b/gi
  ];

  const found: string[] = [];
  for (const pattern of patterns) {
    const matches = query.match(pattern);
    if (matches) {
      found.push(...matches.map(m => m.trim()));
    }
  }

  return [...new Set(found)]; // Remove duplicates
}

function extractPlanetName(query: string): string | null {
  const names = extractPlanetNames(query);
  return names.length > 0 ? names[0] : null;
}

function parseImpliedFilters(query: string): Partial<QueryFilter> {
  const filters: Partial<QueryFilter> = {};

  // Mission filters
  if (query.includes('kepler') && !query.includes('tess') && !query.includes('k2')) {
    filters.mission = ['Kepler'];
  } else if (query.includes('tess') && !query.includes('kepler') && !query.includes('k2')) {
    filters.mission = ['TESS'];
  } else if (query.includes('k2') && !query.includes('kepler') && !query.includes('tess')) {
    filters.mission = ['K2'];
  }

  // Confirmation status
  if (query.includes('confirmed') && !query.includes('candidate')) {
    filters.disposition = ['CONFIRMED'];
  } else if (query.includes('candidate') && !query.includes('confirmed')) {
    filters.disposition = ['CANDIDATE'];
  }

  return filters;
}

function parseSmartFilters(query: string): Partial<QueryFilter> {
  const normalizedQuery = normalizeSynonyms(query);
  const filters: Partial<QueryFilter> = {};

  // Size-based filters with solar system planet comparisons
  if (normalizedQuery.includes('earth-sized') || (normalizedQuery.includes('like earth') && normalizedQuery.includes('size'))) {
    filters.radius = [0.8, 1.2];
  } else if (normalizedQuery.includes('super-earth')) {
    filters.radius = [1.5, 2.0];
  } else if (normalizedQuery.includes('jupiter') && (normalizedQuery.includes('like') || normalizedQuery.includes('sized'))) {
    filters.radius = [9, 14];
  } else if (normalizedQuery.includes('saturn') && (normalizedQuery.includes('like') || normalizedQuery.includes('sized'))) {
    filters.radius = [7, 11];
  } else if (normalizedQuery.includes('neptune') && (normalizedQuery.includes('like') || normalizedQuery.includes('sized'))) {
    filters.radius = [3, 5];
  } else if (normalizedQuery.includes('uranus') && (normalizedQuery.includes('like') || normalizedQuery.includes('sized'))) {
    filters.radius = [3.5, 5];
  } else if (normalizedQuery.includes('mars') && (normalizedQuery.includes('like') || normalizedQuery.includes('sized'))) {
    filters.radius = [0.4, 0.7];
  } else if (normalizedQuery.includes('venus') && (normalizedQuery.includes('like') || normalizedQuery.includes('sized'))) {
    filters.radius = [0.9, 1.0];
  } else if (normalizedQuery.includes('small')) {
    filters.radius = [0.5, 2.0];
  } else if (normalizedQuery.includes('large')) {
    filters.radius = [6, 100];
  }

  // Temperature-based
  if ((normalizedQuery.includes('habitable') || normalizedQuery.includes('goldilocks')) && !normalizedQuery.includes('zone')) {
    filters.equilibrium_temp = [200, 350];
  } else if (normalizedQuery.includes('hot') && !normalizedQuery.includes('jupiter')) {
    filters.equilibrium_temp = [350, 3000];
  } else if (normalizedQuery.includes('cold') || normalizedQuery.includes('frozen')) {
    filters.equilibrium_temp = [0, 200];
  }

  // Orbital period
  if (normalizedQuery.includes('hot jupiter')) {
    filters.radius = [8, 15];
    filters.period = [0.5, 10];
  } else if (normalizedQuery.includes('close orbit') || normalizedQuery.includes('short period')) {
    filters.period = [0, 10];
  } else if (normalizedQuery.includes('long orbit') || normalizedQuery.includes('long period')) {
    filters.period = [100, 10000];
  } else if (normalizedQuery.includes('habitable zone') || normalizedQuery.includes('goldilocks zone')) {
    filters.period = [200, 500];
  }

  // Distance
  if (normalizedQuery.includes('nearby') || normalizedQuery.includes('close to us') || normalizedQuery.includes('nearest')) {
    filters.distance = [0, 100];
  } else if (normalizedQuery.includes('distant')) {
    filters.distance = [1000, 10000];
  }

  // Mission-specific
  if (normalizedQuery.includes('from kepler') || (normalizedQuery.includes('kepler') && !normalizedQuery.includes('-'))) {
    filters.mission = ['Kepler'];
  } else if (normalizedQuery.includes('from tess') || (normalizedQuery.includes('tess') && !normalizedQuery.includes('toi'))) {
    filters.mission = ['TESS'];
  } else if (normalizedQuery.includes('from k2') || normalizedQuery.includes('k2 mission')) {
    filters.mission = ['K2'];
  }

  // Confirmation status
  if (normalizedQuery.includes('confirmed') && !normalizedQuery.includes('candidate')) {
    filters.disposition = ['CONFIRMED'];
  } else if (normalizedQuery.includes('candidate') && !normalizedQuery.includes('confirmed')) {
    filters.disposition = ['CANDIDATE'];
  } else if (normalizedQuery.includes('false positive')) {
    filters.disposition = ['FALSE POSITIVE'];
  }

  return filters;
}

export function generateClarificationResponse(intent: QueryIntent): string {
  if (!intent.clarificationNeeded) {
    return '';
  }

  let response = intent.clarificationNeeded + '\n\n';

  if (intent.suggestions && intent.suggestions.length > 0) {
    response += '**Examples:**\n';
    intent.suggestions.forEach(suggestion => {
      response += `- ${suggestion}\n`;
    });
  }

  return response.trim();
}
