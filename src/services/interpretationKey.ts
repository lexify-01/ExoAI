import type { ExoplanetData } from '../types';

export interface ColumnDefinition {
  name: string;
  plainEnglish: string;
  unit?: string;
  example?: string;
}

export const INTERPRETATION_KEY: Record<string, ColumnDefinition> = {
  name: {
    name: 'Planet Name',
    plainEnglish: 'The official catalog name of the exoplanet',
    example: 'Kepler-22 b, TOI-700 d'
  },
  mission: {
    name: 'Mission',
    plainEnglish: 'The space telescope mission that discovered or observed this planet',
    example: 'Kepler, TESS, K2'
  },
  disposition: {
    name: 'Confirmation Status',
    plainEnglish: 'Whether the planet is confirmed, a candidate, or a false positive',
    example: 'CONFIRMED, CANDIDATE, FALSE POSITIVE'
  },
  period: {
    name: 'Orbital Period',
    plainEnglish: 'How many Earth days it takes the planet to complete one orbit around its star',
    unit: 'days',
    example: '365 days = 1 Earth year'
  },
  radius: {
    name: 'Planet Radius',
    plainEnglish: 'How big the planet is compared to Earth',
    unit: 'Earth radii (R⊕)',
    example: '1 = Earth-sized, 11 = Jupiter-sized'
  },
  equilibrium_temp: {
    name: 'Equilibrium Temperature',
    plainEnglish: 'The estimated surface temperature if the planet had no atmosphere',
    unit: 'Kelvin (K)',
    example: '288K = Earth-like, 400K = hot, 100K = frozen'
  },
  insolation_flux: {
    name: 'Insolation Flux',
    plainEnglish: 'How much sunlight energy the planet receives compared to Earth',
    unit: 'Earth flux',
    example: '1 = Earth-like, <1 = colder, >1 = hotter'
  },
  transit_depth: {
    name: 'Transit Depth',
    plainEnglish: 'The percentage of starlight blocked when the planet passes in front of its star',
    unit: 'parts per million (ppm)',
    example: 'Larger planets block more light'
  },
  transit_duration: {
    name: 'Transit Duration',
    plainEnglish: 'How long the planet takes to cross in front of its star',
    unit: 'hours',
    example: 'Earth takes about 13 hours to transit the Sun'
  },
  snr: {
    name: 'Signal-to-Noise Ratio',
    plainEnglish: 'How clear and confident the detection is (higher = more reliable)',
    example: 'SNR > 10 is usually considered good'
  },
  star_temp: {
    name: 'Star Temperature',
    plainEnglish: 'The surface temperature of the host star',
    unit: 'Kelvin (K)',
    example: '5778K = Sun-like, >7000K = hot blue star, <4000K = cool red star'
  },
  star_radius: {
    name: 'Star Radius',
    plainEnglish: 'How big the host star is compared to our Sun',
    unit: 'Solar radii (R☉)',
    example: '1 = Sun-sized, 0.5 = red dwarf, 10 = red giant'
  },
  star_mass: {
    name: 'Star Mass',
    plainEnglish: 'How heavy the host star is compared to our Sun',
    unit: 'Solar masses (M☉)',
    example: '1 = Sun mass, 0.1 = small red dwarf, 2 = massive star'
  },
  distance: {
    name: 'Distance from Earth',
    plainEnglish: 'How far away the star system is from Earth',
    unit: 'parsecs (pc)',
    example: '1 parsec ≈ 3.26 light-years, 100 pc ≈ 326 light-years'
  },
  ra: {
    name: 'Right Ascension',
    plainEnglish: 'The celestial longitude coordinate (like longitude on Earth, but for the sky)',
    unit: 'degrees',
    example: 'Used with declination to locate objects in the sky'
  },
  dec: {
    name: 'Declination',
    plainEnglish: 'The celestial latitude coordinate (like latitude on Earth, but for the sky)',
    unit: 'degrees',
    example: 'Used with right ascension to locate objects in the sky'
  }
};

export function describePlanetSize(radius: number | null): string {
  if (!radius) return 'size unknown';

  if (radius < 0.5) return 'smaller than Earth';
  if (radius >= 0.5 && radius < 0.8) return 'smaller than Earth';
  if (radius >= 0.8 && radius <= 1.25) return 'roughly Earth-sized';
  if (radius > 1.25 && radius <= 2.0) return 'a super-Earth (larger than Earth but smaller than Neptune)';
  if (radius > 2.0 && radius <= 4.0) return 'Neptune-sized (a small ice giant)';
  if (radius > 4.0 && radius <= 8.0) return 'between Neptune and Jupiter in size';
  if (radius > 8.0 && radius <= 15.0) return 'roughly Jupiter-sized (a gas giant)';
  return 'larger than Jupiter (a massive gas giant)';
}

export function describeOrbitalPeriod(period: number | null): string {
  if (!period) return 'orbital period unknown';

  if (period < 1) return `only ${period.toFixed(2)} days (ultra-short period, extremely close to its star)`;
  if (period < 10) return `${period.toFixed(1)} days (very close to its star, likely very hot)`;
  if (period < 50) return `${period.toFixed(1)} days (close orbit)`;
  if (period < 200) return `${period.toFixed(1)} days (moderate orbit)`;
  if (period < 365) return `${period.toFixed(0)} days (approaching Earth-like orbit)`;
  if (period >= 365 && period <= 500) return `${period.toFixed(0)} days (roughly ${(period/365).toFixed(1)} Earth years - potentially in the habitable zone)`;
  if (period < 1000) return `${period.toFixed(0)} days (${(period/365).toFixed(1)} Earth years)`;
  return `${period.toFixed(0)} days (${(period/365).toFixed(1)} Earth years - distant orbit)`;
}

export function describeTemperature(temp: number | null): string {
  if (!temp) return 'temperature unknown';

  if (temp < 100) return `${temp.toFixed(0)}K (extremely cold, well below freezing)`;
  if (temp < 200) return `${temp.toFixed(0)}K (very cold, frozen world)`;
  if (temp >= 200 && temp <= 350) return `${temp.toFixed(0)}K (temperate - liquid water could exist on the surface)`;
  if (temp > 350 && temp <= 500) return `${temp.toFixed(0)}K (hot - too warm for liquid water)`;
  if (temp > 500 && temp <= 1000) return `${temp.toFixed(0)}K (very hot - scorching temperatures)`;
  return `${temp.toFixed(0)}K (extremely hot - hot enough to melt metal)`;
}

export function describeDistance(distance: number | null): string {
  if (!distance) return 'distance unknown';

  const lightYears = distance * 3.26;

  if (distance < 10) return `${distance.toFixed(1)} parsecs (about ${lightYears.toFixed(0)} light-years - very close by cosmic standards)`;
  if (distance < 50) return `${distance.toFixed(1)} parsecs (about ${lightYears.toFixed(0)} light-years - relatively nearby)`;
  if (distance < 100) return `${distance.toFixed(0)} parsecs (about ${lightYears.toFixed(0)} light-years)`;
  if (distance < 500) return `${distance.toFixed(0)} parsecs (about ${lightYears.toFixed(0)} light-years)`;
  return `${distance.toFixed(0)} parsecs (about ${lightYears.toFixed(0)} light-years - distant)`;
}

export function describeStarType(starTemp: number | null): string {
  if (!starTemp) return 'unknown star type';

  if (starTemp < 3700) return 'a cool red dwarf star (M-type)';
  if (starTemp < 5200) return 'an orange dwarf star (K-type)';
  if (starTemp >= 5200 && starTemp <= 6000) return 'a yellow dwarf star like our Sun (G-type)';
  if (starTemp > 6000 && starTemp <= 7500) return 'a yellow-white star (F-type)';
  if (starTemp > 7500 && starTemp <= 10000) return 'a white star (A-type)';
  return 'a hot blue-white star (B-type)';
}

export function describeInsolation(insolation: number | null): string {
  if (!insolation) return 'sunlight level unknown';

  if (insolation < 0.25) return `receives ${(insolation * 100).toFixed(0)}% of Earth's sunlight (very cold)`;
  if (insolation < 0.75) return `receives ${(insolation * 100).toFixed(0)}% of Earth's sunlight (cooler than Earth)`;
  if (insolation >= 0.75 && insolation <= 1.5) return `receives similar sunlight to Earth (potentially habitable)`;
  if (insolation > 1.5 && insolation <= 5) return `receives ${insolation.toFixed(1)}× Earth's sunlight (hotter than Earth)`;
  return `receives ${insolation.toFixed(1)}× Earth's sunlight (extremely hot)`;
}

export function generatePlainEnglishSummary(planet: ExoplanetData): string {
  const parts: string[] = [];

  parts.push(`**${planet.name}**`);

  if (planet.disposition === 'CONFIRMED') {
    parts.push('is a confirmed exoplanet');
  } else if (planet.disposition.includes('CANDIDATE')) {
    parts.push('is an exoplanet candidate (still being verified)');
  } else if (planet.disposition === 'FALSE POSITIVE' || planet.disposition === 'FP') {
    parts.push('was initially detected but turned out to be a false positive (not actually a planet)');
  } else {
    parts.push('is an exoplanet');
  }

  parts.push(`spotted by ${planet.mission}.`);

  if (planet.radius) {
    parts.push(`\n\n**Size:** It's ${describePlanetSize(planet.radius)} (${planet.radius.toFixed(2)}× Earth's radius).`);
  }

  if (planet.period) {
    parts.push(`**Orbit:** One year on this world lasts ${describeOrbitalPeriod(planet.period)}.`);
  }

  if (planet.star_temp) {
    parts.push(`\n\n**The star:** It orbits ${describeStarType(planet.star_temp)} (temperature: ${planet.star_temp.toFixed(0)}K).`);
  }

  if (planet.equilibrium_temp) {
    const tempInsight = getTemperatureInsight(planet.equilibrium_temp);
    parts.push(`**Planet temperature:** ${describeTemperature(planet.equilibrium_temp)}. ${tempInsight}`);
  }

  if (planet.insolation_flux) {
    parts.push(`**Sunlight:** It ${describeInsolation(planet.insolation_flux)}.`);
  }

  if (planet.distance) {
    parts.push(`\n\n**Distance from us:** ${describeDistance(planet.distance)}.`);
    const travelTime = getTravelTimeContext(planet.distance);
    if (travelTime) {
      parts.push(travelTime);
    }
  }

  if (planet.snr && planet.snr > 20) {
    parts.push(`\n\n**Detection quality:** High confidence! The signal is very clear (SNR: ${planet.snr.toFixed(1)}).`);
  } else if (planet.snr && planet.snr < 10) {
    parts.push(`\n\n**Detection quality:** Weak signal (SNR: ${planet.snr.toFixed(1)})—this detection needs more data to confirm.`);
  }

  const habitabilityNote = assessHabitability(planet);
  if (habitabilityNote) {
    parts.push(`\n\n**Habitability note:** ${habitabilityNote}`);
  }

  return parts.join(' ');
}

function getTemperatureInsight(temp: number): string {
  if (temp >= 200 && temp <= 350) {
    return 'That\'s in the range where liquid water could exist—exciting for the search for life!';
  } else if (temp > 1000) {
    return 'Hot enough to vaporize rock!';
  } else if (temp < 100) {
    return 'Any water here would be frozen solid.';
  }
  return '';
}

function getTravelTimeContext(distance: number): string | null {
  const lightYears = distance * 3.26;

  if (lightYears < 10) {
    return 'At light speed, you could get there in less than a decade!';
  } else if (lightYears < 50) {
    return 'That\'s pretty close by galactic standards—one of our cosmic neighbors.';
  } else if (lightYears > 1000) {
    return 'That\'s incredibly far—the light we see from this system left before recorded human history.';
  }
  return null;
}

function assessHabitability(planet: ExoplanetData): string | null {
  if (!planet.radius || !planet.equilibrium_temp) {
    return null;
  }

  const isRocky = planet.radius >= 0.8 && planet.radius <= 2.0;
  const isTemperate = planet.equilibrium_temp >= 200 && planet.equilibrium_temp <= 350;

  if (isRocky && isTemperate) {
    return 'This world is Earth-sized with a temperate climate—a prime candidate for habitability studies!';
  } else if (isRocky && !isTemperate) {
    return 'It\'s rocky like Earth, but the temperature makes life unlikely.';
  } else if (!isRocky && isTemperate) {
    return 'The temperature is right, but it\'s likely a gas giant without a solid surface.';
  }

  return null;
}
