export interface ConceptExplanation {
  term: string;
  shortDefinition: string;
  detailedExplanation: string;
  whyItMatters: string;
  example?: string;
  relatedTerms?: string[];
}

export const EXOPLANET_CONCEPTS: Record<string, ConceptExplanation> = {
  exoplanet: {
    term: 'Exoplanet',
    shortDefinition: 'A planet that orbits a star outside our solar system',
    detailedExplanation: 'The word "exo" means "outside"—so exoplanets are planets beyond our Sun\'s family. Until 1992, we didn\'t know if other stars had planets. Now we\'ve discovered over 5,000 confirmed exoplanets, and we think nearly every star has at least one planet orbiting it. That means there could be trillions of planets in our galaxy alone!',
    whyItMatters: 'Finding exoplanets helps us answer profound questions: Are we alone? How common are Earth-like worlds? How do planetary systems form?',
    example: 'Kepler-452b is an exoplanet about 1,400 light-years away—it\'s roughly Earth-sized and orbits in its star\'s habitable zone.',
    relatedTerms: ['habitable zone', 'transit method', 'planet candidate']
  },

  'habitable zone': {
    term: 'Habitable Zone',
    shortDefinition: 'The region around a star where liquid water could exist on a planet\'s surface',
    detailedExplanation: 'Also called the "Goldilocks zone"—not too hot, not too cold, but just right for liquid water. The zone\'s distance depends on the star\'s temperature. Hot stars have their habitable zone farther out; cool red dwarfs have it closer in. Earth sits comfortably in our Sun\'s habitable zone. But remember: being in the habitable zone doesn\'t guarantee life—you also need the right atmosphere, geology, and chemistry.',
    whyItMatters: 'Liquid water is essential for all life we know. Finding planets in habitable zones is our best bet for discovering alien life.',
    example: 'TOI-700 d is in its star\'s habitable zone—about the size of Earth and receives about 86% of the energy Earth gets from the Sun.',
    relatedTerms: ['equilibrium temperature', 'insolation flux', 'Earth-like']
  },

  'transit method': {
    term: 'Transit Method',
    shortDefinition: 'Detecting planets by watching for tiny dips in starlight when they pass in front of their star',
    detailedExplanation: 'Imagine watching a firefly fly in front of a distant searchlight—you\'d see a tiny flicker. That\'s essentially what telescopes like Kepler and TESS do. When a planet transits (crosses in front of) its star from our perspective, it blocks a tiny fraction of the star\'s light. Earth blocks about 0.008% of the Sun\'s light. By measuring these dips repeatedly, we can figure out the planet\'s size, orbital period, and sometimes even atmospheric composition!',
    whyItMatters: 'This is how we\'ve found most known exoplanets. It\'s reliable, repeatable, and gives us tons of information.',
    example: 'Kepler-7b creates a 0.04% dip in its star\'s light every 4.9 days—that tells us it\'s Jupiter-sized and very close to its star.',
    relatedTerms: ['transit depth', 'transit duration', 'orbital period', 'signal-to-noise ratio']
  },

  'transit depth': {
    term: 'Transit Depth',
    shortDefinition: 'The percentage of starlight blocked when a planet passes in front of its star',
    detailedExplanation: 'This is directly related to the planet\'s size. A bigger planet blocks more light, creating a deeper transit. The depth is measured in parts per million (ppm) or percentage. Jupiter transiting the Sun would cause about a 1% dip. Earth causes only 0.008%. That\'s why finding Earth-sized planets is so challenging—you need incredibly precise measurements to detect such tiny dips!',
    whyItMatters: 'Transit depth tells us how big the planet is compared to its star. It\'s one of our most reliable measurements.',
    example: 'If a transit depth is 10,000 ppm (1%), and we know the star\'s size, we can calculate the planet is roughly Jupiter-sized.',
    relatedTerms: ['transit method', 'planet radius', 'signal-to-noise ratio']
  },

  'orbital period': {
    term: 'Orbital Period',
    shortDefinition: 'The time it takes a planet to complete one orbit around its star',
    detailedExplanation: 'This is like the planet\'s "year." Earth\'s orbital period is 365.25 days. Some exoplanets orbit their stars in mere hours (ultra-hot worlds), while others take decades. The period tells us about the planet\'s distance from its star through Kepler\'s laws of planetary motion. Short periods mean the planet is close and likely very hot. Longer periods suggest cooler, more distant orbits.',
    whyItMatters: 'The orbital period helps us understand the planet\'s temperature, formation history, and whether it might be habitable.',
    example: 'Hot Jupiter WASP-12b orbits its star in just 1.09 days—it\'s so close that it\'s being torn apart by tidal forces!',
    relatedTerms: ['semi-major axis', 'year', 'habitable zone']
  },

  'planet radius': {
    term: 'Planet Radius',
    shortDefinition: 'How big the planet is, usually measured in Earth radii (R⊕)',
    detailedExplanation: 'We measure exoplanet sizes by comparing them to Earth. A radius of 1 R⊕ means Earth-sized. Jupiter is 11 R⊕. Saturn is 9 R⊕. The radius tells us a lot: planets under 2 R⊕ are likely rocky like Earth. Between 2-4 R⊕, they\'re probably "mini-Neptunes" with thick atmospheres. Above 6 R⊕, they\'re gas giants. The radius-mass relationship helps us figure out what the planet is made of—rock, ice, or gas.',
    whyItMatters: 'Size is destiny for planets. It determines composition, atmosphere, gravity, and potential for life.',
    example: 'Kepler-10b has a radius of 1.47 R⊕—that makes it a "super-Earth," probably rocky but bigger and denser than Earth.',
    relatedTerms: ['super-Earth', 'gas giant', 'ice giant', 'rocky planet']
  },

  'equilibrium temperature': {
    term: 'Equilibrium Temperature',
    shortDefinition: 'The estimated temperature of a planet if it had no atmosphere',
    detailedExplanation: 'This is calculated based on how much energy the planet receives from its star and how much it reflects (albedo). It\'s a theoretical "base temperature." Real temperatures can be very different depending on the atmosphere. Earth\'s equilibrium temperature is about 255K (-18°C), but our actual average is 288K (15°C) thanks to greenhouse gases. The equilibrium temp gives us a starting point to guess if water could be liquid.',
    whyItMatters: 'It\'s our first clue about whether a planet is scorching hot, frozen solid, or just right for life.',
    example: 'Venus has an equilibrium temperature of ~230K, but its thick CO₂ atmosphere creates a runaway greenhouse effect, making it 740K!',
    relatedTerms: ['habitable zone', 'insolation flux', 'greenhouse effect']
  },

  'insolation flux': {
    term: 'Insolation Flux',
    shortDefinition: 'How much stellar energy a planet receives compared to Earth',
    detailedExplanation: 'Earth receives about 1,361 watts per square meter from the Sun—that\'s our baseline (1.0 Earth flux). An exoplanet with 2.0 flux gets twice as much energy (hotter), while 0.5 flux means half (colder). This depends on the planet\'s distance from its star and the star\'s brightness. Mars receives about 0.43 Earth flux; Venus gets 1.91. The insolation flux is key to understanding planetary climates.',
    whyItMatters: 'This tells us how much heat energy the planet gets—critical for determining temperature and habitability.',
    example: 'Proxima Centauri b, our nearest exoplanet neighbor, receives about 0.65 Earth flux—cooler than Earth but potentially habitable.',
    relatedTerms: ['equilibrium temperature', 'habitable zone', 'stellar radiation']
  },

  'signal-to-noise ratio': {
    term: 'Signal-to-Noise Ratio (SNR)',
    shortDefinition: 'How clear and confident a planet detection is',
    detailedExplanation: 'SNR measures the strength of the planet\'s signal compared to background noise. An SNR of 10 means the signal is 10 times stronger than the noise. Higher SNR = more confident detection. We typically want SNR > 7 for a reliable detection. Low SNR could mean the planet is small, far from its star, or the data is noisy. Multiple transits increase SNR by stacking observations.',
    whyItMatters: 'SNR tells us how trustworthy the detection is. Low SNR detections need more observation before we can confirm them.',
    example: 'A planet candidate with SNR = 25 is very likely real. One with SNR = 5 needs more data and could be a false positive.',
    relatedTerms: ['planet candidate', 'false positive', 'detection confidence']
  },

  'disposition': {
    term: 'Disposition',
    shortDefinition: 'The confirmation status of a planet detection',
    detailedExplanation: 'Planets go through stages: **Candidate** (possible planet, needs more data), **Confirmed** (verified through multiple methods or observations), **False Positive** (turned out not to be a planet—could be a binary star, stellar activity, or instrument noise). Confirming a planet requires ruling out other explanations through follow-up observations, statistical validation, or detecting the planet with multiple methods.',
    whyItMatters: 'Not every signal is a planet! This classification tells us how confident we are that we\'ve actually found a real world.',
    example: 'KOI-123 might start as a "Candidate," then become "Confirmed" after radial velocity measurements, or "False Positive" if it\'s actually an eclipsing binary.',
    relatedTerms: ['planet candidate', 'false positive', 'confirmed planet']
  },

  'hot jupiter': {
    term: 'Hot Jupiter',
    shortDefinition: 'A Jupiter-sized gas giant that orbits very close to its star',
    detailedExplanation: 'These were the first type of exoplanet discovered and shocked astronomers—gas giants aren\'t supposed to form so close to stars! Hot Jupiters orbit their stars in just days or hours, with surface temperatures exceeding 1,000K. They\'re tidally locked (one side always faces the star) and some are so hot their atmospheres are being blown away. We think they formed farther out and migrated inward through gravitational interactions.',
    whyItMatters: 'Hot Jupiters revolutionized our understanding of planet formation. They showed us planetary systems can be wildly different from ours.',
    example: '51 Pegasi b was the first exoplanet found around a Sun-like star (1995)—a hot Jupiter orbiting in just 4.2 days.',
    relatedTerms: ['gas giant', 'orbital migration', 'tidal locking']
  },

  'super-earth': {
    term: 'Super-Earth',
    shortDefinition: 'A rocky planet larger than Earth but smaller than Neptune',
    detailedExplanation: 'These are planets between 1.5 and 2 times Earth\'s radius (some definitions go up to 10 Earth masses). They\'re called "super" because they\'re bigger than Earth, but they\'re still likely rocky. We don\'t have super-Earths in our solar system, but they\'re extremely common in the galaxy. They might have thicker atmospheres, stronger gravity, and active geology. Some could be ocean worlds; others might be barren rock.',
    whyItMatters: 'Super-Earths are the most common type of exoplanet, yet we have no local example to study. They could be prime candidates for life.',
    example: 'Kepler-22b is a super-Earth (2.4 R⊕) in its star\'s habitable zone—we don\'t know if it\'s rocky or has a thick atmosphere.',
    relatedTerms: ['rocky planet', 'mini-Neptune', 'habitable zone']
  },

  'radial velocity': {
    term: 'Radial Velocity Method',
    shortDefinition: 'Detecting planets by measuring how they make their star wobble',
    detailedExplanation: 'Planets don\'t just orbit stars—both orbit their common center of mass. This makes the star wobble slightly. As the star moves toward us, its light shifts bluer (Doppler effect); moving away, it shifts redder. By measuring these tiny wavelength changes, we can detect the planet and even estimate its mass. This was the first method to find exoplanets around Sun-like stars.',
    whyItMatters: 'Radial velocity gives us the planet\'s mass, which transit photometry can\'t. Combined, we get density and composition!',
    example: '51 Pegasi b was discovered this way—its Jupiter mass made its star wobble by 50 m/s (about 180 km/h).',
    relatedTerms: ['Doppler effect', 'planet mass', 'detection methods']
  }
};

export function getConceptExplanation(term: string): ConceptExplanation | null {
  const normalized = term.toLowerCase().trim();
  return EXOPLANET_CONCEPTS[normalized] || null;
}

export function searchConcepts(query: string): ConceptExplanation[] {
  const lowerQuery = query.toLowerCase();
  const results: ConceptExplanation[] = [];

  for (const concept of Object.values(EXOPLANET_CONCEPTS)) {
    if (
      concept.term.toLowerCase().includes(lowerQuery) ||
      concept.shortDefinition.toLowerCase().includes(lowerQuery) ||
      concept.detailedExplanation.toLowerCase().includes(lowerQuery)
    ) {
      results.push(concept);
    }
  }

  return results;
}

export function formatConceptExplanation(concept: ConceptExplanation): string {
  let explanation = `# ${concept.term}\n\n`;
  explanation += `**Quick answer:** ${concept.shortDefinition}\n\n`;
  explanation += `## The Details\n\n${concept.detailedExplanation}\n\n`;
  explanation += `## Why This Matters\n\n${concept.whyItMatters}\n\n`;

  if (concept.example) {
    explanation += `## Real Example\n\n${concept.example}\n\n`;
  }

  if (concept.relatedTerms && concept.relatedTerms.length > 0) {
    explanation += `## Related Concepts\n\n`;
    explanation += concept.relatedTerms.map(t => `- ${t}`).join('\n');
  }

  return explanation;
}

export function getAllConcepts(): ConceptExplanation[] {
  return Object.values(EXOPLANET_CONCEPTS);
}
