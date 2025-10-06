export interface MissionInfo {
  name: string;
  fullName: string;
  launchDate: string;
  endDate?: string;
  status: 'active' | 'completed';
  description: string;
  strengths: string[];
  discoveries: string;
  altitude?: string;
  orbit?: string;
  method: string;
}

export const MISSION_DATABASE: Record<string, MissionInfo> = {
  'Kepler': {
    name: 'Kepler',
    fullName: 'Kepler Space Telescope',
    launchDate: 'March 2009',
    endDate: 'October 2018',
    status: 'completed',
    description: 'The original exoplanet hunter that revolutionized our understanding of planets beyond our solar system. It stared at a single patch of sky containing 150,000 stars for four years.',
    strengths: [
      'Discovered over 2,600 confirmed exoplanets',
      'Found planets ranging from Earth-sized to larger than Jupiter',
      'Identified many planets in their star\'s habitable zone',
      'Used the transit method with incredible precision'
    ],
    discoveries: 'Kepler taught us that planets are everywhere—nearly every star has at least one planet, and Earth-sized worlds are common.',
    method: 'Transit photometry—watching for tiny dips in starlight when planets pass in front of their stars'
  },
  'TESS': {
    name: 'TESS',
    fullName: 'Transiting Exoplanet Survey Satellite',
    launchDate: 'April 2018',
    status: 'active',
    description: 'TESS is surveying the entire sky, looking for planets around the brightest, nearest stars. Unlike Kepler which focused on one region, TESS scans everything.',
    strengths: [
      'Surveys 85% of the sky',
      'Focuses on nearby, bright stars (easier to study with other telescopes)',
      'Discovers planets perfect for atmospheric characterization',
      'Finds planets around stars we can actually see with backyard telescopes'
    ],
    discoveries: 'TESS has found thousands of planet candidates, including some of the most promising targets for the search for life.',
    method: 'Transit photometry across the whole sky, with 27-day observation sectors'
  },
  'K2': {
    name: 'K2',
    fullName: 'Kepler Second Mission (K2)',
    launchDate: 'May 2014',
    endDate: 'October 2018',
    status: 'completed',
    description: 'After Kepler lost two reaction wheels, engineers repurposed it for K2—a new mission that observed different fields of stars every 80 days.',
    strengths: [
      'Observed over 500,000 stars across multiple campaigns',
      'Found planets around young stars and star clusters',
      'Studied a wider variety of stellar environments',
      'Discovered over 500 confirmed planets'
    ],
    discoveries: 'K2 showed that Kepler could adapt and continue the planet hunt even with technical challenges.',
    method: 'Transit photometry with periodic repointing to different sky regions'
  },
  'NEOSSAT': {
    name: 'NEOSSAT',
    fullName: 'Near-Earth Object Surveillance Satellite',
    launchDate: 'February 2013',
    status: 'active',
    altitude: '~780 km',
    orbit: 'Sun-synchronous polar orbit, completing one orbit every ~100 minutes',
    description: 'A small Canadian space telescope designed to detect and track asteroids and satellites near Earth. Unlike exoplanet missions, NEOSSAT looks for objects in our own solar system.',
    strengths: [
      'Watches space near the Sun where ground telescopes can\'t see',
      'Can observe continuously without day/night cycles',
      'Tracks near-Earth objects and space debris',
      'Provides unique vantage point from orbit'
    ],
    discoveries: 'NEOSSAT acts like a space detective for asteroids—finding objects that could come close to Earth and need monitoring.',
    method: 'Direct imaging and tracking of asteroids and near-Earth objects'
  }
};

export function getMissionExplanation(missionName: string): string {
  const mission = MISSION_DATABASE[missionName];
  if (!mission) {
    return `${missionName} is a space mission that has contributed to our understanding of exoplanets.`;
  }

  let explanation = `**${mission.fullName}** launched in ${mission.launchDate}`;

  if (mission.status === 'completed' && mission.endDate) {
    explanation += ` and completed its mission in ${mission.endDate}`;
  } else if (mission.status === 'active') {
    explanation += ` and is still actively observing`;
  }

  explanation += `.\\n\\n${mission.description}\\n\\n`;

  explanation += `**What makes ${mission.name} special:**\\n`;
  mission.strengths.forEach(strength => {
    explanation += `- ${strength}\\n`;
  });

  explanation += `\\n**Key contribution:** ${mission.discoveries}\\n\\n`;
  explanation += `**Detection method:** ${mission.method}`;

  if (mission.altitude) {
    explanation += `\\n\\n**Orbit details:** ${mission.altitude} altitude, ${mission.orbit}`;
  }

  return explanation;
}

export function compareMissions(mission1: string, mission2: string): string {
  const m1 = MISSION_DATABASE[mission1];
  const m2 = MISSION_DATABASE[mission2];

  if (!m1 || !m2) {
    return `I don't have detailed information about one or both of those missions. Try asking about Kepler, TESS, K2, or NEOSSAT!`;
  }

  let comparison = `# ${m1.name} vs ${m2.name}\\n\\n`;

  comparison += `**${m1.name}** (${m1.launchDate} - ${m1.endDate || 'ongoing'})\\n`;
  comparison += `${m1.description}\\n\\n`;

  comparison += `**${m2.name}** (${m2.launchDate} - ${m2.endDate || 'ongoing'})\\n`;
  comparison += `${m2.description}\\n\\n`;

  comparison += `## Key Differences\\n\\n`;

  if (m1.method !== m2.method) {
    comparison += `**Observation strategy:**\\n`;
    comparison += `- ${m1.name}: ${m1.method}\\n`;
    comparison += `- ${m2.name}: ${m2.method}\\n\\n`;
  }

  comparison += `**Strengths of ${m1.name}:**\\n`;
  m1.strengths.slice(0, 3).forEach(s => comparison += `- ${s}\\n`);

  comparison += `\\n**Strengths of ${m2.name}:**\\n`;
  m2.strengths.slice(0, 3).forEach(s => comparison += `- ${s}\\n`);

  comparison += `\\n**Bottom line:** Both missions are crucial to exoplanet science, but they complement each other by observing different types of stars and using different strategies.`;

  return comparison;
}

export function explainMissionContext(missionName: string): string {
  const contexts: Record<string, string> = {
    'Kepler': 'Kepler was the pioneering mission that proved planets are everywhere. It watched one region of space continuously, finding thousands of worlds.',
    'TESS': 'TESS is like Kepler\'s successor, but it surveys the ENTIRE sky looking for planets around our nearest stellar neighbors.',
    'K2': 'K2 was Kepler\'s "second life"—after hardware failures, engineers cleverly repurposed the spacecraft to keep discovering planets.',
    'NEOSSAT': 'Unlike planet-hunting missions, NEOSSAT looks for asteroids and space objects within our own solar system—it\'s a guardian watching for potential Earth-approaching objects.'
  };

  return contexts[missionName] || `${missionName} has contributed valuable data to our understanding of space.`;
}

export function getAllMissions(): MissionInfo[] {
  return Object.values(MISSION_DATABASE);
}

export function isExoplanetMission(missionName: string): boolean {
  const exoplanetMissions = ['Kepler', 'TESS', 'K2'];
  return exoplanetMissions.includes(missionName);
}

export interface DatabaseInfo {
  name: string;
  tableName: string;
  mission: string;
  description: string;
  keyColumns: string[];
  recordCount: string;
  dateRange: string;
  uniqueFeatures: string[];
  bestFor: string[];
}

export const DATABASE_INFO: Record<string, DatabaseInfo> = {
  kepler: {
    name: 'Kepler Objects Database',
    tableName: 'kepler_objects',
    mission: 'Kepler',
    description: 'Contains all objects observed by the original Kepler mission (2009-2013), including confirmed planets, candidates, and false positives from the prime Kepler field in Cygnus-Lyra.',
    keyColumns: ['kepler_name', 'koi_name', 'disposition', 'period', 'radius', 'equilibrium_temp', 'insolation_flux', 'snr'],
    recordCount: '~9,500+ objects',
    dateRange: '2009-2013 observations',
    uniqueFeatures: [
      'Most comprehensive single-field survey',
      'Longest continuous observation period (4 years)',
      'Best for statistical studies of planet occurrence rates',
      'Includes 150,000 stars monitored continuously'
    ],
    bestFor: [
      'Finding planets in the original Kepler field',
      'Statistical analysis of planet populations',
      'Long-period planets (up to 4+ years)',
      'Studying planetary system architecture'
    ]
  },
  tess: {
    name: 'TESS Objects Database',
    tableName: 'tess_objects',
    mission: 'TESS',
    description: 'Contains TESS Objects of Interest (TOIs) from the all-sky survey. TESS observes 85% of the sky in 27-day sectors, focusing on nearby bright stars perfect for follow-up.',
    keyColumns: ['toi_name', 'tfopwg_disposition', 'period', 'radius', 'equilibrium_temp', 'star_temp', 'distance'],
    recordCount: '~7,000+ TOIs',
    dateRange: '2018-present (actively updated)',
    uniqueFeatures: [
      'All-sky coverage (85% of celestial sphere)',
      'Focuses on nearby bright stars (10-100x closer than Kepler)',
      'Best targets for atmospheric characterization with JWST',
      'Stars visible to amateur telescopes'
    ],
    bestFor: [
      'Nearby planets perfect for detailed follow-up',
      'Bright host stars you can observe yourself',
      'Most recent discoveries (2018+)',
      'Planets ideal for atmospheric studies'
    ]
  },
  k2: {
    name: 'K2 Objects Database',
    tableName: 'k2_objects',
    mission: 'K2',
    description: 'The K2 mission repurposed Kepler after reaction wheel failures. Observed different fields every ~80 days across 19 campaigns, discovering planets around diverse stellar types including young stars.',
    keyColumns: ['epic_id', 'planet_name', 'archive_disposition', 'period', 'radius', 'equilibrium_temp', 'campaign'],
    recordCount: '~1,000+ objects',
    dateRange: '2014-2018 (19 campaigns)',
    uniqueFeatures: [
      'Multiple diverse sky fields (not just one region)',
      'Young stars and star clusters',
      'Variable stellar populations',
      'Fills gap between Kepler and TESS'
    ],
    bestFor: [
      'Planets around young stars',
      'Different stellar environments than Kepler',
      'Specific targeted fields of interest',
      'Complementary to Kepler prime mission'
    ]
  }
};

export function getDatabaseInfo(dbName: string): DatabaseInfo | null {
  const normalized = dbName.toLowerCase().trim();
  return DATABASE_INFO[normalized] || null;
}

export function compareDatabases(db1: string, db2: string): string {
  const d1 = getDatabaseInfo(db1);
  const d2 = getDatabaseInfo(db2);

  if (!d1 || !d2) {
    return 'I need valid database names. Try: kepler, tess, or k2.';
  }

  let comparison = `# ${d1.name} vs ${d2.name}\n\n`;

  comparison += `## ${d1.mission}\n${d1.description}\n`;
  comparison += `**Size:** ${d1.recordCount} | **Period:** ${d1.dateRange}\n\n`;

  comparison += `## ${d2.mission}\n${d2.description}\n`;
  comparison += `**Size:** ${d2.recordCount} | **Period:** ${d2.dateRange}\n\n`;

  comparison += `## Key Differences\n\n`;
  comparison += `**${d1.mission} is best for:**\n`;
  d1.bestFor.forEach(item => comparison += `- ${item}\n`);

  comparison += `\n**${d2.mission} is best for:**\n`;
  d2.bestFor.forEach(item => comparison += `- ${item}\n`);

  return comparison;
}

export function explainAllDatabases(): string {
  let explanation = '# The Three Exoplanet Databases\n\n';
  explanation += 'ExoGPT searches three comprehensive databases from NASA\'s planet-hunting missions:\n\n';

  for (const db of Object.values(DATABASE_INFO)) {
    explanation += `## ${db.name} (${db.recordCount})\n\n`;
    explanation += `${db.description}\n\n`;
    explanation += `**What makes it unique:**\n`;
    db.uniqueFeatures.forEach(feature => explanation += `- ${feature}\n`);
    explanation += '\n';
  }

  explanation += '\n**Together, these databases give us a comprehensive view of exoplanet diversity across different stellar environments and observation strategies!**';

  return explanation;
}
