import { classifyIntent, offTopicMessage } from './intents';
import { formatStructuredResponse, AnswerParts } from './responseFormatter';
import {
  countEarthSized,
  analyzeRadiusByTeff,
  findPlanetsByPeriod,
  countByDisposition,
  getHabitableZoneCandidates,
  findPlanetsByTemperature,
  findVenusLikePlanets,
  AnalysisResult
} from './dataAnalysis';
import { getMissionExplanation, explainAllDatabases } from './missionKnowledge';
import { getPlanetComparison, SOLAR_SYSTEM_PLANETS } from './solarSystemKnowledge';
import { handleSolarSystemPlanetQuestion } from './planetQuestions';
import { getConceptExplanation, formatConceptExplanation, searchConcepts } from './exoplanetKnowledge';
import { getDatabaseState, getLoadedDatabaseSummary } from './databaseState';
import { executeEnhancedQuery, searchPlanetByName } from './enhancedQueryRouter';
import { analyzeQueryIntent } from './queryUnderstanding';
import type { QueryFilter } from '../types';

export async function handleSpaceQuery(query: string): Promise<string> {
  const intent = classifyIntent(query);

  if (intent === 'OFF_TOPIC') {
    return offTopicMessage();
  }

  const lowerQuery = query.toLowerCase();
  const dbState = getDatabaseState();

  if (!dbState.isLoaded) {
    return formatStructuredResponse({
      answer: "The database hasn't been loaded yet. Click **Load NASA Data** below to import the latest exoplanet catalog from Kepler, TESS, and K2 missions.",
      how: [
        'Checked database state and found no data loaded',
        'Data import is required before I can analyze exoplanet statistics'
      ]
    });
  }

  const queryIntent = analyzeQueryIntent(query);

  if (queryIntent.type === 'specific_planet' && queryIntent.extractedInfo?.planetName) {
    const planet = await searchPlanetByName(queryIntent.extractedInfo.planetName);
    if (planet) {
      return formatStructuredResponse({
        answer: `**${planet.name}** (${planet.mission} Mission)\n\n` +
                `**Status:** ${planet.disposition}\n` +
                (planet.radius ? `**Size:** ${planet.radius.toFixed(2)} Earth radii\n` : '') +
                (planet.period ? `**Orbital Period:** ${planet.period.toFixed(2)} days\n` : '') +
                (planet.equilibrium_temp ? `**Temperature:** ${planet.equilibrium_temp.toFixed(0)}K\n` : '') +
                (planet.distance ? `**Distance:** ${planet.distance.toFixed(1)} parsecs (~${(planet.distance * 3.26).toFixed(1)} light-years)\n` : '') +
                (planet.star_temp ? `**Host Star Temp:** ${planet.star_temp.toFixed(0)}K\n` : ''),
        how: [
          `Searched database for planet "${queryIntent.extractedInfo.planetName}"`,
          `Found match in ${planet.mission} catalog`
        ]
      });
    }
  }

  if (queryIntent.type === 'filter_search' && queryIntent.extractedInfo?.filters) {
    const result = await executeEnhancedQuery(query, queryIntent.extractedInfo.filters);

    const wantsNameList = lowerQuery.includes('name') || lowerQuery.includes('list') ||
                          lowerQuery.includes('show me') || lowerQuery.includes('what are');

    if (wantsNameList && result.data.length > 0) {
      const displayLimit = 100;
      const planetsToShow = result.data.slice(0, displayLimit);
      const moreCount = result.data.length > displayLimit ? result.data.length - displayLimit : 0;

      const tableRows = planetsToShow.map(p => [
        p.name || 'N/A',
        p.disposition || 'N/A',
        p.radius ? p.radius.toFixed(2) : 'N/A',
        p.period ? p.period.toFixed(2) : 'N/A',
        p.equilibrium_temp ? p.equilibrium_temp.toFixed(0) : 'N/A',
        p.distance ? p.distance.toFixed(1) : 'N/A',
        p.mission || 'N/A'
      ]);

      let answer = `**Found ${result.data.length} exoplanets** (showing first ${planetsToShow.length})`;
      if (moreCount > 0) {
        answer += ` — ${moreCount} more available`;
      }
      if (result.cached) {
        answer += '\n\n*Retrieved from cache for faster performance*';
      }

      return formatStructuredResponse({
        answer,
        how: [
          `Applied filters: ${JSON.stringify(queryIntent.extractedInfo.filters)}`,
          `Retrieved ${result.data.length} matching exoplanets`,
          result.cached ? 'Used cached results' : 'Fresh query executed',
          `Displaying detailed table for first ${planetsToShow.length} planets`
        ],
        table: {
          headers: ['Planet Name', 'Status', 'Radius (R⊕)', 'Period (days)', 'Temp (K)', 'Distance (pc)', 'Mission'],
          rows: tableRows
        }
      });
    }

    return formatStructuredResponse({
      answer: result.summary + (result.cached ? '\n\n*Retrieved from cache for faster performance*' : ''),
      how: [
        `Applied filters: ${JSON.stringify(queryIntent.extractedInfo.filters)}`,
        `Found ${result.data.length} matching exoplanets`,
        result.cached ? 'Used cached results' : 'Fresh query executed'
      ]
    });
  }

  if (intent === 'SPACE_ANALYSIS') {
    return await handleAnalysisQuery(query, lowerQuery);
  }

  return await handleInfoQuery(query, lowerQuery, dbState);
}

async function handleAnalysisQuery(query: string, lowerQuery: string): Promise<string> {
  if ((lowerQuery.includes('name') || lowerQuery.includes('list')) && lowerQuery.includes('earth') && (lowerQuery.includes('size') || lowerQuery.includes('exoplanet'))) {
    const result = await executeEnhancedQuery(query, { radius: [0.8, 1.2] });
    const displayLimit = 100;
    const planetsToShow = result.data.slice(0, displayLimit);
    const moreCount = result.data.length > displayLimit ? result.data.length - displayLimit : 0;

    const tableRows = planetsToShow.map(p => [
      p.name || 'N/A',
      p.disposition || 'N/A',
      p.radius ? p.radius.toFixed(2) : 'N/A',
      p.period ? p.period.toFixed(2) : 'N/A',
      p.equilibrium_temp ? p.equilibrium_temp.toFixed(0) : 'N/A',
      p.distance ? p.distance.toFixed(1) : 'N/A',
      p.mission || 'N/A'
    ]);

    let answer = `**Found ${result.data.length} Earth-sized exoplanets** (showing first ${planetsToShow.length})`;
    if (moreCount > 0) {
      answer += ` — ${moreCount} more available`;
    }
    if (result.cached) {
      answer += '\n\n*Retrieved from cache for faster performance*';
    }

    return formatStructuredResponse({
      answer,
      how: [
        'Filtered for Earth-sized planets (0.8-1.2 Earth radii)',
        `Retrieved ${result.data.length} matching exoplanets`,
        result.cached ? 'Used cached results' : 'Fresh query executed',
        `Displaying detailed table for first ${planetsToShow.length} planets`
      ],
      table: {
        headers: ['Planet Name', 'Status', 'Radius (R⊕)', 'Period (days)', 'Temp (K)', 'Distance (pc)', 'Mission'],
        rows: tableRows
      }
    });
  }

  // Check for size comparisons with solar system planets
  for (const [key, planet] of Object.entries(SOLAR_SYSTEM_PLANETS)) {
    if (lowerQuery.includes(key) && (
      lowerQuery.includes('size') ||
      lowerQuery.includes('radius') ||
      lowerQuery.includes('how many') ||
      lowerQuery.includes('big as') ||
      lowerQuery.includes('small as')
    ) && !lowerQuery.includes('temperature') && !lowerQuery.includes('cold') && !lowerQuery.includes('hot')) {
      const filters: QueryFilter = {
        radius: planet.radiusRange
      };
      const result = await executeEnhancedQuery(query, filters);
      const contextInfo = `\n\n**Context:** ${planet.name} is ${planet.radiusEarths}\u00d7 Earth's radius. ${planet.description}`;
      return formatStructuredResponse({
        answer: result.summary + contextInfo,
        how: [
          `Filtered for ${planet.name}-sized planets (${planet.radiusRange[0]}-${planet.radiusRange[1]} Earth radii)`,
          `Found ${result.data.length} matching exoplanets`,
          result.cached ? 'Used cached results' : 'Fresh query executed'
        ]
      });
    }
  }

  if (lowerQuery.includes('how many') && (lowerQuery.includes('confirmed') || lowerQuery.includes('candidate') || lowerQuery.includes('status') || lowerQuery.includes('disposition'))) {
    const result = await countByDisposition();
    return formatAnalysisResult(result);
  }

  if ((lowerQuery.includes('habitable') || lowerQuery.includes('goldilocks')) && (lowerQuery.includes('zone') || lowerQuery.includes('candidate'))) {
    const result = await getHabitableZoneCandidates();
    return formatAnalysisResult(result);
  }

  if (lowerQuery.includes('venus')) {
    const result = await findVenusLikePlanets();
    return formatAnalysisResult(result);
  }

  // Check for temperature comparisons with solar system planets
  for (const [key, planet] of Object.entries(SOLAR_SYSTEM_PLANETS)) {
    if (lowerQuery.includes(key) && planet.tempRange && (
      lowerQuery.includes('cold as') ||
      lowerQuery.includes('hot as') ||
      lowerQuery.includes('temperature') ||
      lowerQuery.includes('how many')
    )) {
      const result = await findPlanetsByTemperature(planet.tempRange[0], planet.tempRange[1]);
      const contextInfo = `\n\n**Context:** ${planet.name} has a temperature range of ${planet.tempRange[0]}-${planet.tempRange[1]}K (${planet.tempRange[0] - 273}°C to ${planet.tempRange[1] - 273}°C). ${planet.description}`;
      return formatAnalysisResult(result) + contextInfo;
    }
  }

  if ((lowerQuery.includes('temperature') || lowerQuery.includes('teff') || lowerQuery.includes('hot')) && (lowerQuery.includes('star') || lowerQuery.includes('radius') || lowerQuery.includes('trend') || lowerQuery.includes('relation'))) {
    const result = await analyzeRadiusByTeff();
    return formatAnalysisResult(result);
  }

  if (lowerQuery.includes('period') || lowerQuery.includes('orbit')) {
    const periodMatch = query.match(/(\d+(?:\.\d+)?)\s*(?:to|-|and)\s*(\d+(?:\.\d+)?)/);
    if (periodMatch) {
      const min = parseFloat(periodMatch[1]);
      const max = parseFloat(periodMatch[2]);
      const result = await findPlanetsByPeriod(min, max);
      return formatAnalysisResult(result);
    } else if (lowerQuery.includes('short') || lowerQuery.includes('quick') || lowerQuery.includes('fast')) {
      const result = await findPlanetsByPeriod(undefined, 10);
      return formatAnalysisResult(result);
    } else if (lowerQuery.includes('long') || lowerQuery.includes('slow')) {
      const result = await findPlanetsByPeriod(100, undefined);
      return formatAnalysisResult(result);
    }
  }

  return formatStructuredResponse({
    answer: "I can analyze that! Tell me exactly which metric or filter you want.",
    how: [
      'Recognized analysis intent but need more specific parameters',
      'Loaded the exoplanet database and ready to compute stats'
    ]
  }) + '\n\n**Examples:**\n- "How many Earth-sized planets?"\n- "Show habitable zone candidates"\n- "What exoplanets are as hot as Venus?"\n- "Find planets with period 10-100 days"';
}

async function handleInfoQuery(query: string, lowerQuery: string, dbState: any): Promise<string> {
  // Check for solar system planet comparisons
  for (const [key, planet] of Object.entries(SOLAR_SYSTEM_PLANETS)) {
    if (lowerQuery.includes(key) && (
      lowerQuery.includes('cold as') ||
      lowerQuery.includes('hot as') ||
      lowerQuery.includes('size of') ||
      lowerQuery.includes('like') ||
      lowerQuery.includes('similar to') ||
      lowerQuery.includes('temperature') ||
      lowerQuery.includes('how many')
    )) {
      const offerSearch = !lowerQuery.includes('what is') && !lowerQuery.includes('tell me about') && !lowerQuery.includes('explain');

      let answer = `**${planet.name}** is a ${planet.type.replace('_', ' ')} in our solar system.\n\n`;
      answer += `**Size:** ${planet.radiusEarths}× Earth's radius\n`;
      if (planet.tempRange) {
        answer += `**Temperature:** ${planet.tempRange[0]}-${planet.tempRange[1]}K (${planet.tempRange[0] - 273}°C to ${planet.tempRange[1] - 273}°C)\n`;
      }
      answer += `\n${planet.description}\n\n`;
      answer += `**Exoplanet Context:** ${planet.exoplanetContext}`;

      if (offerSearch) {
        answer += `\n\n---\n\n**Would you like me to search our NASA database for exoplanets similar to ${planet.name}?**\n\n`;
        answer += `Try asking:\n`;
        if (planet.tempRange) {
          answer += `- "Find exoplanets with temperature ${planet.tempRange[0]}-${planet.tempRange[1]}K"\n`;
        }
        answer += `- "Show planets with radius ${planet.radiusRange[0]}-${planet.radiusRange[1]} Earth radii"\n`;
        if (planet.tempRange && planet.radiusRange) {
          answer += `- "Find ${planet.name}-like exoplanets" (combining both size and temperature)`;
        }
      }

      return formatStructuredResponse({
        answer,
        how: [
          `Retrieved information about ${planet.name} from solar system knowledge base`,
          offerSearch ? `Offered to search NASA database for similar exoplanets` : 'Provided educational context'
        ]
      });
    }
  }

  if (lowerQuery.includes('kepler') && lowerQuery.includes('mission')) {
    return formatStructuredResponse({
      answer: getMissionExplanation('Kepler'),
      how: ['Retrieved mission overview from the knowledge base']
    });
  }

  if (lowerQuery.includes('tess') && lowerQuery.includes('mission')) {
    return formatStructuredResponse({
      answer: getMissionExplanation('TESS'),
      how: ['Retrieved mission overview from the knowledge base']
    });
  }

  if (lowerQuery.includes('k2') && lowerQuery.includes('mission')) {
    return formatStructuredResponse({
      answer: getMissionExplanation('K2'),
      how: ['Retrieved mission overview from the knowledge base']
    });
  }

  if (lowerQuery.includes('database') || lowerQuery.includes('data source') || lowerQuery.includes('what data')) {
    return formatStructuredResponse({
      answer: explainAllDatabases() + '\n\n' + getLoadedDatabaseSummary(dbState),
      how: ['Described all three mission databases', 'Checked current database load status']
    });
  }

  if (lowerQuery.includes('transit method') || (lowerQuery.includes('transit') && lowerQuery.includes('work'))) {
    const concept = getConceptExplanation('transit_method');
    return formatStructuredResponse({
      answer: concept ? formatConceptExplanation(concept) : 'The transit method detects exoplanets by measuring tiny dips in starlight when a planet passes in front of its star.',
      how: ['Retrieved detection method explanation from knowledge base']
    });
  }

  if (lowerQuery.includes('habitable zone') || lowerQuery.includes('goldilocks zone')) {
    const concept = getConceptExplanation('habitable_zone');
    return formatStructuredResponse({
      answer: concept ? formatConceptExplanation(concept) : 'The habitable zone is the region around a star where liquid water could exist on a planet\'s surface—not too hot, not too cold.',
      how: ['Retrieved habitable zone definition from knowledge base']
    });
  }

  if (lowerQuery.includes('what is') || lowerQuery.includes('explain') || lowerQuery.includes('tell me about')) {
    const words = lowerQuery.split(/\s+/);
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (word.length > 4) {
        const concept = getConceptExplanation(word);
        if (concept) {
          return formatStructuredResponse({
            answer: formatConceptExplanation(concept),
            how: [`Found explanation for "${word}" in knowledge base`]
          });
        }
        const related = searchConcepts(word);
        if (related.length > 0) {
          return formatStructuredResponse({
            answer: formatConceptExplanation(related[0]),
            how: [`Found related concept for "${word}" in knowledge base`]
          });
        }
      }
    }
  }

  if (lowerQuery.includes('exoplanet') && !lowerQuery.includes('how many')) {
    return formatStructuredResponse({
      answer: `An **exoplanet** is a planet that orbits a star outside our solar system. Until 1992, we didn't know if other stars had planets. Now we've found over 5,000!\n\n**Key facts:**\n- Nearly every star has at least one planet\n- They range from smaller than Earth to much larger than Jupiter\n- Some orbit in habitable zones where liquid water could exist\n- We find them using methods like transit photometry and radial velocity\n\n**Want to explore?** I have ${dbState.totalCount.toLocaleString()} exoplanets loaded from NASA. Try asking:\n- "How many Earth-sized exoplanets?"\n- "Show planets as cold as Neptune"\n- "Find Jupiter-sized planets"`,
      how: ['Used fundamental astronomy knowledge', 'Offered database search options']
    });
  }

  // Handle general solar system planet questions
  const planetQuestion = handleSolarSystemPlanetQuestion(query, lowerQuery);
  if (planetQuestion) {
    return planetQuestion;
  }


  return formatStructuredResponse({
    answer: `I understand exoplanet science, mission data, and astronomy concepts. **${dbState.totalCount.toLocaleString()} exoplanets** are loaded and ready to explore!`,
    how: ['Checked database state', 'Ready to answer questions or analyze data']
  }) + '\n\n**Try asking:**\n- "How many Earth-sized planets?"\n- "What is the transit method?"\n- "Show habitable zone candidates"\n- "Tell me about the Kepler mission"';
}

function formatAnalysisResult(result: AnalysisResult): string {
  return formatStructuredResponse({
    answer: result.answer,
    how: result.how,
    table: result.table
  });
}
