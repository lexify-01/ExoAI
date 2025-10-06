import type { ExoplanetData } from '../types';
import type { QueryTool } from './queryRouter';
import { analyzeExoplanetData, generateSimplifiedSummary } from './dataAnalyzer';
import { generatePlainEnglishSummary, INTERPRETATION_KEY } from './interpretationKey';

export function generateConversationalResponse(
  query: string,
  tool: QueryTool,
  data?: ExoplanetData[],
  baseExplanation?: string
): string {
  const lowerQuery = query.toLowerCase();

  if (tool === 'info') {
    return addPersonalTouch(baseExplanation || "I'd be happy to explain that! What would you like to know about?");
  }

  if (tool === 'clarification') {
    return addPersonalTouch(
      baseExplanation ||
      "I want to help you find exactly what you're curious about! Could you tell me a bit more?\n\n" +
      "For example, are you wondering about:\n" +
      "- A specific exoplanet or star system?\n" +
      "- Planets with certain characteristics?\n" +
      "- How we detect and study these distant worlds?\n" +
      "- Mission data from Kepler, TESS, or K2?"
    );
  }

  if (tool === 'ml') {
    return "Let me analyze those characteristics for you. I'll use patterns learned from thousands of known exoplanets to predict what this could be. You'll see confidence scores and which features matter most—like a detective examining clues!";
  }

  if (tool === 'visualization') {
    return "I'll create some visuals to help you see the patterns! Charts and graphs can reveal relationships that numbers alone might hide.";
  }

  if (tool === 'comparison') {
    return "Great question! I'll put those two side-by-side and highlight what makes each one unique—their sizes, temperatures, orbits, and more. Think of it as a cosmic comparison sheet.";
  }

  if (!data || data.length === 0) {
    return generateEmpatheticNoResultsResponse(lowerQuery);
  }

  const analysis = analyzeExoplanetData(data);
  return generateDetailedResponse(query, data, analysis);
}

function addPersonalTouch(response: string): string {
  return response;
}

function generateEmpatheticNoResultsResponse(query: string): string {
  let response = "Hmm, I couldn't find any planets matching those exact criteria in the archive. ";

  if (query.includes('habitable') || query.includes('earth-like')) {
    response += "Finding truly Earth-like worlds is the holy grail of exoplanet science—they're rare and precious!\n\n";
  } else {
    response += "Sometimes the search parameters are too specific, or we simply haven't discovered planets like that yet.\n\n";
  }

  response += "**Here's what you can try:**\n";
  response += "- Broaden the ranges a bit (e.g., larger size range, wider temperature window)\n";
  response += "- Try a different mission: Kepler, TESS, or K2 each have different strengths\n";
  response += "- Ask me \"What is [term]?\" if you want to understand the science better\n";
  response += "- Just say \"Show me interesting planets\" and let me surprise you!\n\n";
  response += "**Remember:** We've only discovered ~5,000 exoplanets so far. The universe has billions more waiting to be found!";

  return response;
}

function generateDetailedResponse(
  query: string,
  data: ExoplanetData[],
  analysis: ReturnType<typeof analyzeExoplanetData>
): string {
  const lowerQuery = query.toLowerCase();
  const parts: string[] = [];

  if (data.length === 1) {
    return generateHumanizedSinglePlanetSummary(data[0]);
  }

  if (data.length <= 5 && data.length > 0) {
    parts.push(generateSmallSetIntro(data.length, lowerQuery));
    data.forEach((planet, index) => {
      parts.push(generateHumanizedSinglePlanetSummary(planet));
      if (index < data.length - 1) {
        parts.push('\n---\n');
      }
    });
    return parts.join('\n');
  }

  parts.push(generateEngagingIntro(analysis, lowerQuery));

  const missions = Object.entries(analysis.summary.byMission);
  if (missions.length > 0) {
    parts.push('**Where this data comes from:**');
    missions.forEach(([mission, count]) => {
      const missionContext = getMissionContext(mission);
      parts.push(`- ${mission}: ${count} objects ${missionContext}`);
    });
    parts.push('');
  }

  parts.push('**What we know about these worlds:**');
  if (analysis.summary.confirmed > 0) {
    parts.push(`- ✓ ${analysis.summary.confirmed} confirmed planets (verified through multiple observations)`);
  }
  if (analysis.summary.candidates > 0) {
    parts.push(`- ⏳ ${analysis.summary.candidates} candidates (promising signals awaiting confirmation)`);
  }
  if (analysis.summary.falsePositives > 0) {
    parts.push(`- ✗ ${analysis.summary.falsePositives} false positives (turned out not to be planets)`);
  }
  parts.push('');

  if (analysis.statistics.radius) {
    const { radius } = analysis.statistics;
    parts.push('**Sizes and types:**');
    if (radius.earthLike > 0) {
      parts.push(`- ${radius.earthLike} Earth-sized worlds (0.8-1.5× Earth's radius)—potentially rocky like our home`);
    }
    if (radius.superEarth > 0) {
      parts.push(`- ${radius.superEarth} super-Earths (1.5-2× Earth)—bigger than Earth, smaller than Neptune`);
    }
    if (radius.neptuneLike > 0) {
      parts.push(`- ${radius.neptuneLike} Neptune-like planets (2-6× Earth)—ice and gas giants`);
    }
    if (radius.jupiterLike > 0) {
      parts.push(`- ${radius.jupiterLike} Jupiter-sized giants (>6× Earth)—massive gas balls`);
    }
    parts.push(`- Smallest to largest: ${radius.min.toFixed(2)}× to ${radius.max.toFixed(2)}× Earth's size`);
    parts.push('');
  }

  if (analysis.statistics.period) {
    const { period } = analysis.statistics;
    parts.push('**Orbital characteristics:**');
    if (period.shortPeriod > 0) {
      parts.push(`- ${period.shortPeriod} \"scorching hot\" worlds (<10 day orbits)—so close they're tidally locked`);
    }
    if (period.habitableZone > 0) {
      parts.push(`- ${period.habitableZone} in the \"Goldilocks zone\" (200-500 days)—where liquid water might exist!`);
    }
    const avgYears = (period.avg / 365).toFixed(1);
    parts.push(`- Average orbit: ${period.avg.toFixed(0)} days (about ${avgYears} Earth years)`);
    parts.push('');
  }

  if (analysis.statistics.temperature) {
    const { temperature } = analysis.statistics;
    parts.push('**Temperature profiles:**');
    if (temperature.temperate > 0) {
      parts.push(`- ${temperature.temperate} temperate worlds (200-350K)—where water could be liquid`);
    }
    if (temperature.hot > 0) {
      parts.push(`- ${temperature.hot} blazing hot (>350K)—molten surfaces and extreme conditions`);
    }
    if (temperature.cold > 0) {
      parts.push(`- ${temperature.cold} frozen worlds (<200K)—ice-covered and frigid`);
    }
    parts.push('');
  }

  if (analysis.statistics.distance && analysis.statistics.distance.nearest.length > 0) {
    const nearest = analysis.statistics.distance.nearest[0];
    const distLY = (analysis.statistics.distance.min * 3.26).toFixed(1);
    parts.push(`**Closest to us:** ${nearest.name} at just ${analysis.statistics.distance.min.toFixed(1)} parsecs away (that's about ${distLY} light-years—close by cosmic standards!)\n`);
  }

  if (analysis.insights.length > 0) {
    parts.push('**What this tells us:**');
    analysis.insights.forEach(insight => {
      parts.push(`- ${humanizeInsight(insight)}`);
    });
    parts.push('');
  }

  if (data.length > 10) {
    parts.push('📊 Check out the detailed table below—every number tells a story about these distant worlds.\n');
  }

  parts.push('**Curious to learn more?**');
  parts.push('- Ask me about a specific planet (\"Tell me about Kepler-22 b\")') ;
  parts.push('- Compare two worlds side-by-side');
  parts.push('- Dive deeper into habitable zone candidates');
  parts.push('- Explore how we detect these planets');
  parts.push('- Ask \"What does [term] mean?\" for any confusing jargon');

  return parts.join('\n');
}

function generateSmallSetIntro(count: number, query: string): string {
  if (count === 2) {
    return `Great! I found **${count} planets** that match what you're looking for. Let me tell you about each one:\n`;
  }
  return `I found **${count} interesting worlds** for you. Here's what makes each one unique:\n`;
}

function generateEngagingIntro(analysis: ReturnType<typeof analyzeExoplanetData>, query: string): string {
  const total = analysis.summary.total;
  const lowerQuery = query.toLowerCase();

  // Add context for solar system comparisons
  let contextNote = '';
  if (lowerQuery.includes('saturn')) {
    contextNote = ' (Saturn is about 9× Earth\'s radius—these exoplanets are similar gas giants!)\n';
  } else if (lowerQuery.includes('jupiter')) {
    contextNote = ' (Jupiter is about 11× Earth\'s radius—the largest planet type!)\n';
  } else if (lowerQuery.includes('neptune')) {
    contextNote = ' (Neptune is about 4× Earth\'s radius—ice giants with thick atmospheres!)\n';
  } else if (lowerQuery.includes('mars')) {
    contextNote = ' (Mars is about 0.5× Earth\'s radius—small rocky worlds!)\n';
  }

  if (total > 1000) {
    return `Wow! Your search pulled up **${total.toLocaleString()} exoplanets**${contextNote}—that's a lot of alien worlds! Let me break down what we're looking at:\n`;
  } else if (total > 100) {
    return `I found **${total} exoplanets** matching your criteria.${contextNote} Here's the breakdown of these fascinating worlds:\n`;
  } else if (total > 20) {
    return `Nice! I've got **${total} exoplanets** here that fit what you're looking for.${contextNote} Let's see what they're like:\n`;
  }
  return `Here are the **${total} exoplanets** I found.${contextNote} Each one is unique in its own way:\n`;
}

function generateHumanizedSinglePlanetSummary(planet: ExoplanetData): string {
  return generatePlainEnglishSummary(planet);
}

function getMissionContext(mission: string): string {
  const contexts: Record<string, string> = {
    'Kepler': '(the original planet hunter, 2009-2018)',
    'TESS': '(currently scanning the whole sky)',
    'K2': '(Kepler\'s second mission, different targets)'
  };
  return contexts[mission] || '';
}

function humanizeInsight(insight: string): string {
  return insight;
}

export function generateFollowUpSuggestions(data: ExoplanetData[]): string[] {
  const suggestions: string[] = [];

  if (data.length > 0) {
    const firstPlanet = data[0];
    suggestions.push(`Tell me more about ${firstPlanet.name}`);

    if (data.length > 1) {
      suggestions.push(`Compare ${data[0].name} and ${data[1].name}`);
    }

    const hasRadius = data.some(d => d.radius);
    if (hasRadius) {
      suggestions.push('Show me a period-radius plot of these results');
    }
  }

  suggestions.push('What makes a good exoplanet candidate?');
  suggestions.push('How are false positives identified?');

  return suggestions.slice(0, 4);
}
