import type { ExoplanetData } from '../types';

export interface DataAnalysis {
  summary: {
    total: number;
    byMission: Record<string, number>;
    byDisposition: Record<string, number>;
    confirmed: number;
    candidates: number;
    falsePositives: number;
  };
  statistics: {
    radius?: {
      min: number;
      max: number;
      avg: number;
      median: number;
      earthLike: number;
      superEarth: number;
      neptuneLike: number;
      jupiterLike: number;
    };
    period?: {
      min: number;
      max: number;
      avg: number;
      median: number;
      shortPeriod: number;
      habitableZone: number;
      longPeriod: number;
    };
    distance?: {
      min: number;
      max: number;
      avg: number;
      nearest: ExoplanetData[];
    };
    temperature?: {
      min: number;
      max: number;
      avg: number;
      cold: number;
      temperate: number;
      hot: number;
    };
  };
  insights: string[];
  recommendations: string[];
}

export function analyzeExoplanetData(data: ExoplanetData[]): DataAnalysis {
  const analysis: DataAnalysis = {
    summary: {
      total: data.length,
      byMission: {},
      byDisposition: {},
      confirmed: 0,
      candidates: 0,
      falsePositives: 0
    },
    statistics: {},
    insights: [],
    recommendations: []
  };

  data.forEach(planet => {
    analysis.summary.byMission[planet.mission] = (analysis.summary.byMission[planet.mission] || 0) + 1;
    analysis.summary.byDisposition[planet.disposition] = (analysis.summary.byDisposition[planet.disposition] || 0) + 1;

    if (planet.disposition === 'CONFIRMED') {
      analysis.summary.confirmed++;
    } else if (planet.disposition.includes('CANDIDATE') || planet.disposition === 'PC') {
      analysis.summary.candidates++;
    } else if (planet.disposition === 'FALSE POSITIVE' || planet.disposition === 'FP') {
      analysis.summary.falsePositives++;
    }
  });

  const radiusData = data.filter(d => d.radius).map(d => d.radius!).sort((a, b) => a - b);
  if (radiusData.length > 0) {
    analysis.statistics.radius = {
      min: radiusData[0],
      max: radiusData[radiusData.length - 1],
      avg: radiusData.reduce((a, b) => a + b, 0) / radiusData.length,
      median: radiusData[Math.floor(radiusData.length / 2)],
      earthLike: radiusData.filter(r => r >= 0.8 && r <= 1.5).length,
      superEarth: radiusData.filter(r => r > 1.5 && r <= 2.0).length,
      neptuneLike: radiusData.filter(r => r > 2.0 && r <= 6.0).length,
      jupiterLike: radiusData.filter(r => r > 6.0).length
    };
  }

  const periodData = data.filter(d => d.period).map(d => d.period!).sort((a, b) => a - b);
  if (periodData.length > 0) {
    analysis.statistics.period = {
      min: periodData[0],
      max: periodData[periodData.length - 1],
      avg: periodData.reduce((a, b) => a + b, 0) / periodData.length,
      median: periodData[Math.floor(periodData.length / 2)],
      shortPeriod: periodData.filter(p => p < 10).length,
      habitableZone: periodData.filter(p => p >= 200 && p <= 500).length,
      longPeriod: periodData.filter(p => p > 500).length
    };
  }

  const distanceData = data.filter(d => d.distance).map(d => ({ planet: d, dist: d.distance! })).sort((a, b) => a.dist - b.dist);
  if (distanceData.length > 0) {
    analysis.statistics.distance = {
      min: distanceData[0].dist,
      max: distanceData[distanceData.length - 1].dist,
      avg: distanceData.reduce((sum, d) => sum + d.dist, 0) / distanceData.length,
      nearest: distanceData.slice(0, 5).map(d => d.planet)
    };
  }

  const tempData = data.filter(d => d.equilibrium_temp).map(d => d.equilibrium_temp!).sort((a, b) => a - b);
  if (tempData.length > 0) {
    analysis.statistics.temperature = {
      min: tempData[0],
      max: tempData[tempData.length - 1],
      avg: tempData.reduce((a, b) => a + b, 0) / tempData.length,
      cold: tempData.filter(t => t < 200).length,
      temperate: tempData.filter(t => t >= 200 && t <= 350).length,
      hot: tempData.filter(t => t > 350).length
    };
  }

  generateInsights(analysis);
  generateRecommendations(analysis);

  return analysis;
}

function generateInsights(analysis: DataAnalysis): void {
  const { summary, statistics } = analysis;

  if (summary.total === 0) {
    analysis.insights.push('No data available for analysis.');
    return;
  }

  const confirmationRate = (summary.confirmed / summary.total) * 100;
  analysis.insights.push(
    `Analyzed ${summary.total} objects from NASA's exoplanet archive: ${summary.confirmed} confirmed planets (${confirmationRate.toFixed(1)}% confirmation rate).`
  );

  const missions = Object.entries(summary.byMission);
  if (missions.length > 1) {
    const topMission = missions.sort((a, b) => b[1] - a[1])[0];
    const missionBreakdown = missions.map(([m, c]) => `${m} (${c})`).join(', ');
    analysis.insights.push(
      `Data spans multiple missions: ${missionBreakdown}. ${topMission[0]} contributed the most detections.`
    );
  } else if (missions.length === 1) {
    analysis.insights.push(
      `All ${missions[0][1]} detections are from the ${missions[0][0]} mission.`
    );
  }

  if (statistics.radius) {
    const { earthLike, superEarth, neptuneLike, jupiterLike } = statistics.radius;
    const total = earthLike + superEarth + neptuneLike + jupiterLike;

    if (earthLike > 0) {
      const earthPercent = (earthLike / total) * 100;
      analysis.insights.push(
        `${earthLike} planets (${earthPercent.toFixed(1)}%) are Earth-sized (0.8-1.5 R⊕), potentially rocky worlds.`
      );
    }

    if (superEarth > neptuneLike && superEarth > jupiterLike) {
      analysis.insights.push(
        `Super-Earths (1.5-2 R⊕) are the most common size class with ${superEarth} planets. These may have thick atmospheres.`
      );
    }
  }

  if (statistics.period) {
    const { shortPeriod, habitableZone, avg } = statistics.period;
    const shortPercent = (shortPeriod / summary.total) * 100;

    if (shortPercent > 50) {
      analysis.insights.push(
        `${shortPercent.toFixed(1)}% of planets have orbital periods under 10 days—these are "hot" planets very close to their stars.`
      );
    }

    if (habitableZone > 0) {
      analysis.insights.push(
        `${habitableZone} planets orbit in a range that could support liquid water (200-500 day periods).`
      );
    }
  }

  if (statistics.temperature) {
    const { temperate, hot, cold } = statistics.temperature;

    if (temperate > 0) {
      analysis.insights.push(
        `${temperate} planets have temperate equilibrium temperatures (200-350K), similar to Earth's ~288K.`
      );
    }

    if (hot > temperate + cold) {
      analysis.insights.push(
        `Most planets are extremely hot (>350K), likely due to detection bias favoring close-in planets.`
      );
    }
  }

  if (statistics.distance) {
    const { min, nearest } = statistics.distance;
    if (nearest.length > 0) {
      analysis.insights.push(
        `The nearest system is ${nearest[0].name} at ${min.toFixed(1)} parsecs (~${(min * 3.26).toFixed(1)} light-years).`
      );
    }
  }

  if (summary.candidates > summary.confirmed) {
    analysis.insights.push(
      `There are still ${summary.candidates} candidates awaiting confirmation—exciting discoveries may be coming!`
    );
  }
}

function generateRecommendations(analysis: DataAnalysis): void {
  const { summary, statistics } = analysis;

  if (statistics.radius && statistics.radius.earthLike > 0) {
    analysis.recommendations.push(
      'Focus on Earth-sized planets for habitability studies'
    );
  }

  if (statistics.period && statistics.period.habitableZone > 0) {
    analysis.recommendations.push(
      'Investigate planets with habitable-zone periods for follow-up observations'
    );
  }

  if (statistics.temperature && statistics.temperature.temperate > 0) {
    analysis.recommendations.push(
      'Prioritize planets with temperate temperatures for atmospheric studies'
    );
  }

  if (statistics.distance && statistics.distance.min < 50) {
    analysis.recommendations.push(
      'Nearby systems are ideal candidates for direct imaging and spectroscopy'
    );
  }

  if (summary.candidates > 0) {
    analysis.recommendations.push(
      'Review candidate planets for confirmation with follow-up observations'
    );
  }

  if (analysis.recommendations.length === 0) {
    analysis.recommendations.push('Expand search parameters to find more diverse planets');
  }
}

export function generateSimplifiedSummary(analysis: DataAnalysis): string {
  const parts: string[] = [];

  parts.push(`**Found ${analysis.summary.total} exoplanets**`);
  parts.push('');

  if (analysis.summary.confirmed > 0) {
    parts.push(`✓ ${analysis.summary.confirmed} confirmed planets`);
  }
  if (analysis.summary.candidates > 0) {
    parts.push(`⏳ ${analysis.summary.candidates} candidates awaiting confirmation`);
  }
  parts.push('');

  if (analysis.statistics.radius) {
    parts.push('**Planet Sizes:**');
    if (analysis.statistics.radius.earthLike > 0) {
      parts.push(`- ${analysis.statistics.radius.earthLike} Earth-sized (potentially rocky)`);
    }
    if (analysis.statistics.radius.superEarth > 0) {
      parts.push(`- ${analysis.statistics.radius.superEarth} Super-Earths (1.5-2× Earth)`);
    }
    if (analysis.statistics.radius.neptuneLike > 0) {
      parts.push(`- ${analysis.statistics.radius.neptuneLike} Neptune-sized gas planets`);
    }
    if (analysis.statistics.radius.jupiterLike > 0) {
      parts.push(`- ${analysis.statistics.radius.jupiterLike} Jupiter-sized giants`);
    }
    parts.push('');
  }

  if (analysis.insights.length > 0) {
    parts.push('**Key Insights:**');
    analysis.insights.slice(0, 3).forEach(insight => {
      parts.push(`- ${insight}`);
    });
    parts.push('');
  }

  if (analysis.recommendations.length > 0) {
    parts.push('**Recommendations:**');
    analysis.recommendations.forEach(rec => {
      parts.push(`- ${rec}`);
    });
  }

  return parts.join('\n');
}
