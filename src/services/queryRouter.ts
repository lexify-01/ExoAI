import { supabase } from '../lib/supabase';
import type { ExoplanetData, QueryFilter } from '../types';
import { analyzeQueryIntent, generateClarificationResponse } from './queryUnderstanding';
import { explainPlanetarySize } from './solarSystemKnowledge';
import { getMissionExplanation, compareMissions, explainAllDatabases, compareDatabases, getDatabaseInfo } from './missionKnowledge';
import { getConceptExplanation, formatConceptExplanation, searchConcepts } from './exoplanetKnowledge';

export type QueryTool = 'sql' | 'ml' | 'visualization' | 'comparison' | 'info' | 'clarification';

export interface RouterResult {
  tool: QueryTool;
  data?: ExoplanetData[];
  visualization?: string;
  explanation: string;
  citations: string[];
  query?: string;
}

const GLOSSARY: Record<string, string> = {
  'period': 'Orbital period: Time it takes the planet to complete one orbit around its star',
  'radius': 'Planet radius: Size of the planet measured in Earth radii (R⊕)',
  'snr': 'Signal-to-noise ratio: Measure of detection confidence',
  'disposition': 'Classification status: CONFIRMED (verified planet), CANDIDATE (potential planet), FALSE POSITIVE (not a planet)',
  'transit depth': 'Amount of starlight blocked when planet passes in front of star',
  'insolation flux': 'Amount of stellar energy received by the planet relative to Earth',
  'equilibrium temperature': 'Theoretical surface temperature based on stellar radiation',
  'teff': 'Effective temperature of the host star',
  'databases': 'Information about the three exoplanet databases: Kepler, TESS, and K2',
  'database': 'Information about the exoplanet databases'
};

export async function routeQuery(query: string): Promise<RouterResult> {
  const lowercaseQuery = query.toLowerCase();

  // First, analyze query intent
  const intent = analyzeQueryIntent(query);

  // If ambiguous, ask for clarification
  if (intent.type === 'ambiguous') {
    return {
      tool: 'clarification',
      explanation: generateClarificationResponse(intent),
      citations: []
    };
  }

  // Handle educational queries
  if (intent.type === 'educational' && intent.extractedInfo?.topic) {
    const topic = intent.extractedInfo.topic;

    // Check for mission explanations
    if (topic.includes('mission')) {
      const missionName = topic.replace('_mission', '');
      const missionMap: Record<string, string> = {
        'kepler': 'Kepler',
        'tess': 'TESS',
        'k2': 'K2',
        'neossat': 'NEOSSAT'
      };
      const fullMissionName = missionMap[missionName];
      if (fullMissionName) {
        return {
          tool: 'info',
          explanation: getMissionExplanation(fullMissionName),
          citations: ['NASA mission archives', 'Space telescope documentation']
        };
      }
    }

    // Check for mission comparisons
    if (topic === 'mission_comparison') {
      return {
        tool: 'info',
        explanation: 'I can compare space missions! Try asking: "Compare Kepler and TESS" or "What\'s the difference between K2 and Kepler?"',
        citations: ['NASA mission documentation']
      };
    }

    // Check for database-related queries
    if (topic.includes('database') || query.toLowerCase().includes('three databases')) {
      return {
        tool: 'info',
        explanation: explainAllDatabases(),
        citations: ['NASA Exoplanet Archive', 'Mission documentation']
      };
    }

    // Check for solar system planet comparisons
    const solarSystemExplanation = explainPlanetarySize(query);
    if (solarSystemExplanation) {
      return {
        tool: 'info',
        explanation: solarSystemExplanation,
        citations: ['Solar system data', 'Exoplanet science']
      };
    }

    // Check comprehensive exoplanet knowledge base
    const concept = getConceptExplanation(topic);
    if (concept) {
      return {
        tool: 'info',
        explanation: formatConceptExplanation(concept),
        citations: ['Exoplanet science', 'NASA Exoplanet Archive']
      };
    }

    // Search concepts for partial matches
    const relatedConcepts = searchConcepts(topic);
    if (relatedConcepts.length > 0) {
      return {
        tool: 'info',
        explanation: formatConceptExplanation(relatedConcepts[0]),
        citations: ['Exoplanet science']
      };
    }

    // Check glossary
    const explanation = GLOSSARY[topic] || Object.entries(GLOSSARY)
      .filter(([term]) => topic.includes(term))
      .map(([_, def]) => def)
      .join('. ');

    if (explanation) {
      return {
        tool: 'info',
        explanation,
        citations: ['NASA Exoplanet Archive glossary']
      };
    }

    // For general space topics not in our knowledge base, provide a helpful explanation
    // and suggest the user can ask more specific questions
    return {
      tool: 'info',
      explanation: generateEducationalResponse(query, topic),
      citations: ['Space science', 'Astronomy']
    };
  }

  // Handle statistical queries - search all databases
  if (intent.type === 'statistical') {
    const filters = intent.extractedInfo?.filters || {};
    const data = await executeQuery(filters);

    return {
      tool: 'sql',
      data,
      explanation: `Analyzing ${data.length} exoplanets across all missions`,
      citations: ['NASA Exoplanet Archive (Kepler, TESS, K2)'],
      query: JSON.stringify(filters, null, 2)
    };
  }

  // Handle specific planet search
  if (intent.type === 'specific_planet' && intent.extractedInfo?.planetName) {
    const result = await searchByName(intent.extractedInfo.planetName);

    if (result) {
      return {
        tool: 'sql',
        data: [result],
        explanation: `Found ${result.name} in the ${result.mission} mission`,
        citations: ['NASA Exoplanet Archive'],
        query: `Planet: ${intent.extractedInfo.planetName}`
      };
    } else {
      return {
        tool: 'sql',
        data: [],
        explanation: `I couldn't find a planet named "${intent.extractedInfo.planetName}" in our database. Try checking the spelling or search by characteristics instead.`,
        citations: ['NASA Exoplanet Archive']
      };
    }
  }

  // Handle filter-based searches
  if (intent.type === 'filter_search' && intent.extractedInfo?.filters) {
    const data = await executeQuery(intent.extractedInfo.filters);

    return {
      tool: 'sql',
      data,
      explanation: `Found ${data.length} planets matching your criteria across all missions`,
      citations: ['NASA Exoplanet Archive (Kepler, TESS, K2)'],
      query: JSON.stringify(intent.extractedInfo.filters, null, 2)
    };
  }

  if (lowercaseQuery.includes('compare') || lowercaseQuery.includes('vs')) {
    return {
      tool: 'comparison',
      explanation: 'Initiating comparison mode',
      citations: []
    };
  }

  if (lowercaseQuery.includes('predict') || lowercaseQuery.includes('classify') || lowercaseQuery.includes('ml')) {
    return {
      tool: 'ml',
      explanation: 'Using machine learning classifier for prediction',
      citations: ['LightGBM classifier trained on NASA Exoplanet Archive data']
    };
  }

  if (lowercaseQuery.includes('plot') || lowercaseQuery.includes('chart') || lowercaseQuery.includes('visualize') || lowercaseQuery.includes('distribution')) {
    return {
      tool: 'visualization',
      explanation: 'Generating visualization',
      citations: []
    };
  }

  if ((lowercaseQuery.includes('what is') || lowercaseQuery.includes('explain') || lowercaseQuery.includes('define')) && !lowercaseQuery.includes('about')) {
    const explanation = Object.entries(GLOSSARY)
      .filter(([term]) => lowercaseQuery.includes(term))
      .map(([_, def]) => def)
      .join('. ');

    return {
      tool: 'info',
      explanation: explanation || 'Please specify which term you would like explained.',
      citations: ['NASA Exoplanet Archive glossary']
    };
  }

  // Handle analytical questions about characteristics
  if (lowercaseQuery.includes('close') && (lowercaseQuery.includes('earth') || lowercaseQuery.includes('our planet'))) {
    if (lowercaseQuery.includes('radius') || lowercaseQuery.includes('size')) {
      const filters: QueryFilter = { radius: [0.8, 1.2], disposition: ['CONFIRMED'] };
      const data = await executeQuery(filters);
      return {
        tool: 'sql',
        data,
        explanation: 'Finding planets with Earth-like radius (0.8-1.2 R⊕)',
        citations: ['NASA Exoplanet Archive'],
        query: 'radius: 0.8-1.2 R⊕, confirmed planets'
      };
    }
    if (lowercaseQuery.includes('mass')) {
      return {
        tool: 'sql',
        data: [],
        explanation: 'Earth-like mass data is limited in the archive. Try searching for Earth-sized radius instead.',
        citations: ['NASA Exoplanet Archive']
      };
    }
    if (lowercaseQuery.includes('temperature') || lowercaseQuery.includes('temp')) {
      const filters: QueryFilter = {
        equilibrium_temp: [250, 320],
        disposition: ['CONFIRMED']
      };
      const data = await executeQuery(filters);
      return {
        tool: 'sql',
        data,
        explanation: 'Finding planets with Earth-like temperature (250-320K)',
        citations: ['NASA Exoplanet Archive'],
        query: 'equilibrium_temp: 250-320K, confirmed planets'
      };
    }
  }

  // Check if asking about a specific planet - support natural language variations
  const specificPlanetPatterns = [
    /(?:tell me about|info on|information about|what about|show me|find|get|details on|data for|look up|search for)\s+([A-Z][A-Za-z0-9\s\-\.]+?)(?:\?|$|\s+and|\s+vs|\s+or)/i,
    /(?:describe|explain)\s+([A-Z][A-Za-z0-9\s\-\.]+?)(?:\?|$|\s+and|\s+vs|\s+or)/i,
    /^([A-Z][A-Za-z0-9\s\-\.]+?)(?:\?|$)/i  // Just the planet name alone
  ];

  for (const pattern of specificPlanetPatterns) {
    const match = query.match(pattern);
    if (match) {
      const planetName = match[1].trim();

      // Avoid false matches on common words
      if (planetName.length > 2 && !['what', 'how', 'why', 'when', 'where', 'show', 'list', 'all', 'the planet'].includes(planetName.toLowerCase())) {
        const result = await searchByName(planetName);

        if (result) {
          return {
            tool: 'sql',
            data: [result],
            explanation: `Found information about ${planetName}`,
            citations: ['NASA Exoplanet Archive'],
            query: `Exact match for: ${planetName}`
          };
        } else {
          return {
            tool: 'sql',
            data: [],
            explanation: `No planet found with name "${planetName}"`,
            citations: ['NASA Exoplanet Archive'],
            query: `Searched for: ${planetName}`
          };
        }
      }
    }
  }

  const filters = parseQueryFilters(query);
  const data = await executeQuery(filters);

  return {
    tool: 'sql',
    data,
    explanation: `Found ${data.length} results matching your criteria`,
    citations: ['NASA Exoplanet Archive (Kepler/K2/TESS tables)'],
    query: JSON.stringify(filters, null, 2)
  };
}

function generateEducationalResponse(query: string, topic: string): string {
  const lowerQuery = query.toLowerCase();

  // Provide basic explanations for common terms
  if (lowerQuery.includes('exoplanet') || lowerQuery.includes('extrasolar')) {
    return `An **exoplanet** (or extrasolar planet) is a planet that orbits a star outside our solar system.\n\nUntil 1992, we didn't know if other stars had planets—Earth and the other planets in our solar system were the only ones we knew. Then astronomers discovered the first confirmed exoplanet, and since then we've found over 5,000!\n\n**Key facts:**\n- Nearly every star has at least one planet\n- Exoplanets come in all sizes—from smaller than Earth to much larger than Jupiter\n- Some orbit in "habitable zones" where liquid water could exist\n- We find them using methods like the transit method (watching for dimming starlight) and radial velocity (detecting stellar wobbles)\n\n**Want to explore?** Ask me:\n- "Show me confirmed exoplanets"\n- "Find Earth-sized planets in habitable zones"\n- "What is the transit method?"\n- "Tell me about the Kepler mission"`;
  }

  if (lowerQuery.includes('lightyear') || lowerQuery.includes('light year')) {
    return `A **light-year** is the distance light travels in one year—about 9.46 trillion kilometers (5.88 trillion miles).\n\n**Why we use it:** Space is mind-bogglingly huge! Using kilometers would give us absurdly large numbers. Light-years make distances more comprehensible.\n\n**Examples:**\n- The nearest star (Proxima Centauri) is 4.2 light-years away\n- Many exoplanets are hundreds or thousands of light-years away\n- Our Milky Way galaxy is about 100,000 light-years across\n\n**Fun fact:** When you look at a star 100 light-years away, you're seeing it as it was 100 years ago—the light took that long to reach you!\n\n**Related:** We also use **parsecs** (1 parsec ≈ 3.26 light-years) in astronomy.`;
  }

  if (lowerQuery.includes('parsec')) {
    return `A **parsec** is an astronomical distance unit equal to about 3.26 light-years or 31 trillion kilometers.\n\n**Why "parsec"?** It stands for "parallax arcsecond"—it's based on how stars appear to shift position as Earth orbits the Sun.\n\n**In exoplanet science:**\n- Many nearby exoplanets are within 10-100 parsecs\n- Our database measures distances in parsecs\n- 100 parsecs ≈ 326 light-years\n\n**Example:** If an exoplanet is 50 parsecs away, that's about 163 light-years from Earth.`;
  }

  if (lowerQuery.includes('telescope') || lowerQuery.includes('jwst') || lowerQuery.includes('hubble')) {
    return `Space telescopes have revolutionized exoplanet science!\n\n**Major missions:**\n- **Kepler** (2009-2018): Found 2,600+ confirmed exoplanets by staring at one region of space\n- **TESS** (2018-present): Surveying the whole sky for planets around nearby bright stars\n- **Hubble Space Telescope**: Studies exoplanet atmospheres and characteristics\n- **James Webb Space Telescope (JWST)**: Can detect atmospheric composition and potentially biosignatures\n\n**How they work:** Most use the **transit method**—watching for tiny dips in starlight when a planet passes in front of its star.\n\n**Ask me about:**\n- "Tell me about the Kepler mission"\n- "What is the transit method?"\n- "Show me TESS discoveries"`;
  }

  if (lowerQuery.includes('nasa')) {
    return `**NASA** (National Aeronautics and Space Administration) has been at the forefront of exoplanet discovery!\n\n**NASA's contributions:**\n- Kepler mission: Discovered most known exoplanets\n- TESS mission: Finding planets around our nearest stellar neighbors\n- Maintains the **NASA Exoplanet Archive**—the comprehensive database I search\n- James Webb Space Telescope: Analyzing exoplanet atmospheres\n\n**The data in ExoGPT** comes directly from NASA's Exoplanet Archive, including observations from Kepler, K2, and TESS missions.\n\n**Try asking:**\n- "Show me NASA's confirmed planets"\n- "Tell me about Kepler mission"\n- "Find recent TESS discoveries"`;
  }

  // Default response for general topics
  return `I'd love to help you learn about **${topic}**!\n\nI'm specialized in exoplanet science and have deep knowledge about:\n- Planets beyond our solar system (exoplanets)\n- Space missions (Kepler, TESS, K2)\n- Detection methods and astronomical concepts\n- The NASA Exoplanet Archive databases\n\n**What I can explain:**\n- "What is an exoplanet?"\n- "What is the habitable zone?"\n- "How do we detect exoplanets?"\n- "Tell me about hot Jupiters"\n- "What is the transit method?"\n\n**What I can search:**\n- "Show me Earth-sized planets"\n- "Find planets in habitable zones"\n- "List confirmed Kepler planets"\n\nWhat would you like to explore?`;
}

function parseQueryFilters(query: string): QueryFilter {
  const filters: QueryFilter = {};
  const lowercaseQuery = query.toLowerCase();

  if (lowercaseQuery.includes('kepler') && !lowercaseQuery.includes('tess') && !lowercaseQuery.includes('k2')) {
    filters.mission = ['Kepler'];
  } else if (lowercaseQuery.includes('tess') && !lowercaseQuery.includes('kepler') && !lowercaseQuery.includes('k2')) {
    filters.mission = ['TESS'];
  } else if (lowercaseQuery.includes('k2') && !lowercaseQuery.includes('kepler') && !lowercaseQuery.includes('tess')) {
    filters.mission = ['K2'];
  }

  if (lowercaseQuery.includes('confirmed') && !lowercaseQuery.includes('candidate')) {
    filters.disposition = ['CONFIRMED'];
  } else if (lowercaseQuery.includes('candidate') && !lowercaseQuery.includes('confirmed')) {
    filters.disposition = ['CANDIDATE', 'PC', 'APC'];
  } else if (lowercaseQuery.includes('false positive')) {
    filters.disposition = ['FALSE POSITIVE', 'FP'];
  }

  if (lowercaseQuery.includes('all planets') || lowercaseQuery.includes('show all') || lowercaseQuery.includes('list all')) {
    delete filters.disposition;
  }

  if (lowercaseQuery.includes('habitable') || lowercaseQuery.includes('earth-like') || lowercaseQuery.includes('earthlike')) {
    filters.radius = [0.8, 1.5];
    filters.period = [200, 500];
    filters.disposition = ['CONFIRMED', 'CANDIDATE', 'PC'];
  }

  if (lowercaseQuery.includes('rocky') || lowercaseQuery.includes('terrestrial')) {
    filters.radius = [0.5, 2.0];
  }

  if (lowercaseQuery.includes('gas giant') || (lowercaseQuery.includes('jupiter') && !lowercaseQuery.includes('hot'))) {
    filters.radius = [6, 100];
  }

  // Solar system planet comparisons
  if (lowercaseQuery.includes('like saturn') || lowercaseQuery.includes('saturn-like') || lowercaseQuery.includes('saturn sized')) {
    filters.radius = [7, 11];
  } else if (lowercaseQuery.includes('like jupiter') || lowercaseQuery.includes('jupiter-like') || lowercaseQuery.includes('jupiter sized')) {
    filters.radius = [9, 14];
  } else if (lowercaseQuery.includes('like neptune') || lowercaseQuery.includes('neptune-like') || lowercaseQuery.includes('neptune sized')) {
    filters.radius = [3, 5];
  } else if (lowercaseQuery.includes('like uranus') || lowercaseQuery.includes('uranus-like') || lowercaseQuery.includes('uranus sized')) {
    filters.radius = [3.5, 5];
  } else if (lowercaseQuery.includes('like mars') || lowercaseQuery.includes('mars-like') || lowercaseQuery.includes('mars sized')) {
    filters.radius = [0.4, 0.7];
  } else if (lowercaseQuery.includes('like venus') || lowercaseQuery.includes('venus-like') || lowercaseQuery.includes('venus sized')) {
    filters.radius = [0.9, 1.0];
  }

  if (lowercaseQuery.includes('hot') && (lowercaseQuery.includes('jupiter') || lowercaseQuery.includes('planet'))) {
    filters.period = [0, 10];
    filters.radius = [6, 100];
  }

  if (lowercaseQuery.includes('nearby') || lowercaseQuery.includes('close')) {
    filters.distance = [0, 100];
  }

  const periodMatch = query.match(/period[:\s]+(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/i);
  if (periodMatch) {
    filters.period = [parseFloat(periodMatch[1]), parseFloat(periodMatch[2])];
  }

  const radiusMatch = query.match(/(?:radius|rp?)[:\s<>]+(\d+(?:\.\d+)?)/i);
  if (radiusMatch) {
    filters.radius = [0, parseFloat(radiusMatch[1])];
  }

  const tempMatch = query.match(/(?:temp|teff)[:\s]+(\d+)\s*-\s*(\d+)/i);
  if (tempMatch) {
    filters.star_temp = [parseFloat(tempMatch[1]), parseFloat(tempMatch[2])];
  }

  const distMatch = query.match(/(?:within|distance[:\s<]+)(\d+(?:\.\d+)?)\s*pc/i);
  if (distMatch) {
    filters.distance = [0, parseFloat(distMatch[1])];
  }

  const snrMatch = query.match(/snr[:\s>]+(\d+(?:\.\d+)?)/i);
  if (snrMatch) {
    filters.snr_min = parseFloat(snrMatch[1]);
  }

  return filters;
}

async function executeQuery(filters: QueryFilter): Promise<ExoplanetData[]> {
  const results: ExoplanetData[] = [];

  const missions = filters.mission || ['Kepler', 'TESS', 'K2'];

  if (missions.includes('Kepler')) {
    let query = supabase.from('kepler_objects').select('*');

    if (filters.name) {
      query = query.or(`kepler_name.ilike.%${filters.name}%,koi_name.ilike.%${filters.name}%`);
    }
    if (filters.disposition) {
      query = query.in('disposition', filters.disposition);
    }
    if (filters.period) {
      query = query.gte('period', filters.period[0]).lte('period', filters.period[1]);
    }
    if (filters.radius) {
      query = query.gte('radius', filters.radius[0]).lte('radius', filters.radius[1]);
    }
    if (filters.equilibrium_temp) {
      query = query.gte('equilibrium_temp', filters.equilibrium_temp[0]).lte('equilibrium_temp', filters.equilibrium_temp[1]);
    }
    if (filters.star_temp) {
      query = query.gte('star_temp', filters.star_temp[0]).lte('star_temp', filters.star_temp[1]);
    }
    if (filters.distance) {
      query = query.gte('distance', filters.distance[0]).lte('distance', filters.distance[1]);
    }
    if (filters.snr_min) {
      query = query.gte('snr', filters.snr_min);
    }

    const { data, error } = await query.limit(100);

    if (!error && data) {
      results.push(...data.map(obj => ({
        id: obj.id,
        name: obj.kepler_name || obj.koi_name,
        mission: 'Kepler' as const,
        disposition: obj.disposition,
        period: obj.period || undefined,
        radius: obj.radius || undefined,
        equilibrium_temp: obj.equilibrium_temp || undefined,
        insolation_flux: obj.insolation_flux || undefined,
        transit_depth: obj.transit_depth || undefined,
        transit_duration: obj.transit_duration || undefined,
        snr: obj.snr || undefined,
        star_temp: obj.star_temp || undefined,
        star_radius: obj.star_radius || undefined,
        star_mass: obj.star_mass || undefined,
        distance: obj.distance || undefined,
        source: obj.data_source || undefined,
        last_updated: obj.last_updated
      })));
    }
  }

  if (missions.includes('TESS')) {
    let query = supabase.from('tess_objects').select('*');

    if (filters.name) {
      query = query.ilike('toi_name', `%${filters.name}%`);
    }
    if (filters.disposition) {
      query = query.in('tfopwg_disposition', filters.disposition);
    }
    if (filters.period) {
      query = query.gte('period', filters.period[0]).lte('period', filters.period[1]);
    }
    if (filters.radius) {
      query = query.gte('radius', filters.radius[0]).lte('radius', filters.radius[1]);
    }
    if (filters.equilibrium_temp) {
      query = query.gte('equilibrium_temp', filters.equilibrium_temp[0]).lte('equilibrium_temp', filters.equilibrium_temp[1]);
    }
    if (filters.star_temp) {
      query = query.gte('star_temp', filters.star_temp[0]).lte('star_temp', filters.star_temp[1]);
    }
    if (filters.distance) {
      query = query.gte('distance', filters.distance[0]).lte('distance', filters.distance[1]);
    }
    if (filters.snr_min) {
      query = query.gte('snr', filters.snr_min);
    }

    const { data, error } = await query.limit(100);

    if (!error && data) {
      results.push(...data.map(obj => ({
        id: obj.id,
        name: obj.toi_name,
        mission: 'TESS' as const,
        disposition: obj.tfopwg_disposition,
        period: obj.period || undefined,
        radius: obj.radius || undefined,
        equilibrium_temp: obj.equilibrium_temp || undefined,
        insolation_flux: obj.insolation_flux || undefined,
        transit_depth: obj.transit_depth || undefined,
        transit_duration: obj.transit_duration || undefined,
        snr: obj.snr || undefined,
        star_temp: obj.star_temp || undefined,
        star_radius: obj.star_radius || undefined,
        star_mass: obj.star_mass || undefined,
        distance: obj.distance || undefined,
        source: obj.data_source || undefined,
        last_updated: obj.last_updated
      })));
    }
  }

  if (missions.includes('K2')) {
    let query = supabase.from('k2_objects').select('*');

    if (filters.name) {
      query = query.or(`epic_id.ilike.%${filters.name}%,planet_name.ilike.%${filters.name}%`);
    }
    if (filters.disposition) {
      query = query.in('archive_disposition', filters.disposition);
    }
    if (filters.period) {
      query = query.gte('period', filters.period[0]).lte('period', filters.period[1]);
    }
    if (filters.radius) {
      query = query.gte('radius', filters.radius[0]).lte('radius', filters.radius[1]);
    }
    if (filters.equilibrium_temp) {
      query = query.gte('equilibrium_temp', filters.equilibrium_temp[0]).lte('equilibrium_temp', filters.equilibrium_temp[1]);
    }
    if (filters.star_temp) {
      query = query.gte('star_temp', filters.star_temp[0]).lte('star_temp', filters.star_temp[1]);
    }
    if (filters.distance) {
      query = query.gte('distance', filters.distance[0]).lte('distance', filters.distance[1]);
    }
    if (filters.snr_min) {
      query = query.gte('snr', filters.snr_min);
    }

    const { data, error } = await query.limit(100);

    if (!error && data) {
      results.push(...data.map(obj => ({
        id: obj.id,
        name: obj.planet_name || obj.epic_id,
        mission: 'K2' as const,
        disposition: obj.archive_disposition,
        period: obj.period || undefined,
        radius: obj.radius || undefined,
        equilibrium_temp: obj.equilibrium_temp || undefined,
        insolation_flux: obj.insolation_flux || undefined,
        transit_depth: obj.transit_depth || undefined,
        transit_duration: obj.transit_duration || undefined,
        snr: obj.snr || undefined,
        star_temp: obj.star_temp || undefined,
        star_radius: obj.star_radius || undefined,
        star_mass: obj.star_mass || undefined,
        distance: obj.distance || undefined,
        source: obj.data_source || undefined,
        last_updated: obj.last_updated
      })));
    }
  }

  return results;
}

export async function searchByName(name: string): Promise<ExoplanetData | null> {
  // Normalize: remove extra spaces, handle common variations
  const normalized = name.trim().toLowerCase()
    .replace(/\s+/g, ' ')  // Multiple spaces to single space
    .replace(/\s*-\s*/g, '-')  // "Kepler 1-b" or "Kepler 1 - b" -> "Kepler-1-b"
    .replace(/\s+b$/i, ' b')  // Ensure space before 'b'
    .replace(/\s+c$/i, ' c')  // Ensure space before 'c'
    .replace(/\s+d$/i, ' d'); // Ensure space before 'd'

  // Extract just the numeric/letter parts for flexible matching
  const searchPattern = normalized
    .replace(/[^a-z0-9]/g, '%');  // Replace all non-alphanumeric with wildcards

  const { data: keplerData } = await supabase
    .from('kepler_objects')
    .select('*')
    .or(`koi_name.ilike.%${searchPattern}%,kepler_name.ilike.%${searchPattern}%`)
    .limit(1)
    .maybeSingle();

  if (keplerData) {
    return {
      id: keplerData.id,
      name: keplerData.kepler_name || keplerData.koi_name,
      mission: 'Kepler',
      disposition: keplerData.disposition,
      period: keplerData.period || undefined,
      radius: keplerData.radius || undefined,
      equilibrium_temp: keplerData.equilibrium_temp || undefined,
      insolation_flux: keplerData.insolation_flux || undefined,
      star_temp: keplerData.star_temp || undefined,
      distance: keplerData.distance || undefined,
      source: keplerData.data_source || undefined,
      last_updated: keplerData.last_updated
    };
  }

  const { data: tessData } = await supabase
    .from('tess_objects')
    .select('*')
    .ilike('toi_name', `%${searchPattern}%`)
    .limit(1)
    .maybeSingle();

  if (tessData) {
    return {
      id: tessData.id,
      name: tessData.toi_name,
      mission: 'TESS',
      disposition: tessData.tfopwg_disposition,
      period: tessData.period || undefined,
      radius: tessData.radius || undefined,
      equilibrium_temp: tessData.equilibrium_temp || undefined,
      insolation_flux: tessData.insolation_flux || undefined,
      star_temp: tessData.star_temp || undefined,
      distance: tessData.distance || undefined,
      source: tessData.data_source || undefined,
      last_updated: tessData.last_updated
    };
  }

  const { data: k2Data } = await supabase
    .from('k2_objects')
    .select('*')
    .or(`epic_id.ilike.%${searchPattern}%,planet_name.ilike.%${searchPattern}%`)
    .limit(1)
    .maybeSingle();

  if (k2Data) {
    return {
      id: k2Data.id,
      name: k2Data.planet_name || k2Data.epic_id,
      mission: 'K2',
      disposition: k2Data.archive_disposition,
      period: k2Data.period || undefined,
      radius: k2Data.radius || undefined,
      equilibrium_temp: k2Data.equilibrium_temp || undefined,
      insolation_flux: k2Data.insolation_flux || undefined,
      star_temp: k2Data.star_temp || undefined,
      distance: k2Data.distance || undefined,
      source: k2Data.data_source || undefined,
      last_updated: k2Data.last_updated
    };
  }

  return null;
}
