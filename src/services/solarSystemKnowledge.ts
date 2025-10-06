export interface PlanetComparison {
  name: string;
  radiusEarths: number;
  radiusRange: [number, number];
  tempRange?: [number, number];
  type: 'terrestrial' | 'ice_giant' | 'gas_giant';
  description: string;
  exoplanetContext: string;
}

export const SOLAR_SYSTEM_PLANETS: Record<string, PlanetComparison> = {
  mercury: {
    name: 'Mercury',
    radiusEarths: 0.38,
    radiusRange: [0.3, 0.5],
    tempRange: [400, 700],
    type: 'terrestrial',
    description: 'The smallest planet in our solar system, rocky and cratered',
    exoplanetContext: 'Planets this small are hard to detect, so we haven\'t found many Mercury-sized exoplanets yet.'
  },
  venus: {
    name: 'Venus',
    radiusEarths: 0.95,
    radiusRange: [0.9, 1.0],
    tempRange: [700, 750],
    type: 'terrestrial',
    description: 'Nearly Earth\'s twin in size, but with a crushing atmosphere',
    exoplanetContext: 'Venus-sized planets are in the sweet spot for detection—rocky but substantial enough to create clear transit signals.'
  },
  earth: {
    name: 'Earth',
    radiusEarths: 1.0,
    radiusRange: [0.8, 1.2],
    tempRange: [260, 310],
    type: 'terrestrial',
    description: 'Our home, the perfect reference point',
    exoplanetContext: 'Earth-sized planets in habitable zones are the holy grail of exoplanet science—possible homes for life!'
  },
  mars: {
    name: 'Mars',
    radiusEarths: 0.53,
    radiusRange: [0.4, 0.7],
    tempRange: [200, 240],
    type: 'terrestrial',
    description: 'The red planet, small and rocky with ancient riverbeds',
    exoplanetContext: 'Mars-sized planets are challenging to detect, but could harbor subsurface oceans like Mars once did.'
  },
  jupiter: {
    name: 'Jupiter',
    radiusEarths: 11.2,
    radiusRange: [9, 14],
    tempRange: [110, 150],
    type: 'gas_giant',
    description: 'The king of planets—a massive ball of hydrogen and helium',
    exoplanetContext: 'Jupiter-sized planets create huge transit signals, making them some of the easiest exoplanets to find. "Hot Jupiters" orbit very close to their stars!'
  },
  saturn: {
    name: 'Saturn',
    radiusEarths: 9.4,
    radiusRange: [7, 11],
    tempRange: [80, 100],
    type: 'gas_giant',
    description: 'The ringed beauty, less dense than water',
    exoplanetContext: 'Saturn-sized planets are common discoveries—large enough to detect easily, but lighter than Jupiter. Some might even have rings like Saturn!'
  },
  uranus: {
    name: 'Uranus',
    radiusEarths: 4.0,
    radiusRange: [3.5, 5],
    tempRange: [50, 60],
    type: 'ice_giant',
    description: 'An ice giant tilted on its side',
    exoplanetContext: 'Uranus-sized planets bridge the gap between rocky super-Earths and giant gas planets. They likely have icy cores and thick atmospheres.'
  },
  neptune: {
    name: 'Neptune',
    radiusEarths: 3.9,
    radiusRange: [3, 5],
    tempRange: [50, 60],
    type: 'ice_giant',
    description: 'The windiest planet, a deep blue ice giant',
    exoplanetContext: 'Neptune-like planets are surprisingly common! They\'re big enough to detect but small enough that many formed in planetary systems.'
  }
};

export function getPlanetComparison(planetName: string): PlanetComparison | null {
  const normalized = planetName.toLowerCase().trim();
  return SOLAR_SYSTEM_PLANETS[normalized] || null;
}

export function explainPlanetarySize(query: string): string | null {
  const lowerQuery = query.toLowerCase();

  for (const [key, planet] of Object.entries(SOLAR_SYSTEM_PLANETS)) {
    if (lowerQuery.includes(key)) {
      return `**${planet.name}** is about **${planet.radiusEarths}× Earth's radius** and is a ${planet.type.replace('_', ' ')}. ${planet.description}\n\n**Why this matters for exoplanets:** ${planet.exoplanetContext}`;
    }
  }

  return null;
}

export function getSizeCategory(radiusEarths: number): string {
  if (radiusEarths < 0.5) {
    return 'Sub-Mars (smaller than Mars)';
  } else if (radiusEarths < 0.8) {
    return 'Mars to sub-Earth sized';
  } else if (radiusEarths <= 1.25) {
    return 'Earth-sized (terrestrial)';
  } else if (radiusEarths <= 2.0) {
    return 'Super-Earth (larger rocky planet)';
  } else if (radiusEarths <= 4.0) {
    return 'Sub-Neptune (mini ice giant)';
  } else if (radiusEarths <= 6.0) {
    return 'Neptune-sized (ice giant)';
  } else if (radiusEarths <= 8.0) {
    return 'Saturn to sub-Jupiter';
  } else if (radiusEarths <= 15) {
    return 'Jupiter-sized (gas giant)';
  } else {
    return 'Super-Jupiter (massive gas giant)';
  }
}

export function compareTwoSizes(radius1: number, radius2: number): string {
  const diff = Math.abs(radius1 - radius2);
  const larger = Math.max(radius1, radius2);
  const percentDiff = (diff / larger) * 100;

  if (percentDiff < 10) {
    return 'very similar in size';
  } else if (percentDiff < 30) {
    return 'fairly similar in size';
  } else if (percentDiff < 100) {
    return 'noticeably different in size';
  } else {
    return 'dramatically different in size';
  }
}

export function getAllPlanetComparisons(): PlanetComparison[] {
  return Object.values(SOLAR_SYSTEM_PLANETS);
}
