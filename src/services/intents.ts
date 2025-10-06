export type Intent = "SPACE_INFO" | "SPACE_ANALYSIS" | "OFF_TOPIC" | "CLARIFY";

const SPACE_KEYWORDS = [
  "space", "astronomy", "astrophysics", "exoplanet", "planet", "kepler", "k2", "tess",
  "jwst", "light curve", "orbit", "stellar", "habitable", "transit", "radial velocity",
  "au", "ra", "dec", "spectroscopy", "star", "host star", "eccentricity", "insolation",
  "mission", "telescope", "observation", "discovery", "candidate", "confirmed", "koi",
  "tic", "kic", "photometry", "brightness", "magnitude", "luminosity", "mass", "radius",
  "atmosphere", "biosignature", "goldilocks", "habitable zone", "solar system", "galaxy",
  "nasa", "esa", "spacecraft", "satellite", "period", "year", "day", "parsec", "lightyear"
];

export function classifyIntent(q: string): Intent {
  const s = q.toLowerCase();
  const hasSpaceTerm = SPACE_KEYWORDS.some(k => s.includes(k));

  if (!hasSpaceTerm) return "OFF_TOPIC";

  const wantsAnalysis = /(analy[sz]e|filter|count|compare|trend|plot|stats?|how many|find|show me|list|distribution)/i.test(s);

  return wantsAnalysis ? "SPACE_ANALYSIS" : "SPACE_INFO";
}

export function offTopicMessage(): string {
  return "I'm focused on **space and exoplanets**. Want to rephrase your question in that domain?";
}
