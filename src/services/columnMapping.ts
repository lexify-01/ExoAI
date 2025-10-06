export type ColumnMap = {
  planetName: string[];
  radiusRe: string[];
  periodDays: string[];
  stellarTeff: string[];
  disposition: string[];
  method: string[];
  host: string[];
  ra: string[];
  dec: string[];
  mass: string[];
  insolation: string[];
  eccentricity: string[];
  distance: string[];
};

export const DEFAULT_COLS: ColumnMap = {
  planetName: ["pl_name", "planet_name", "koi_name", "kepler_name", "kepoi_name"],
  radiusRe: ["planet_radius", "koi_prad", "pl_rade", "pl_radj", "koi_pradj"],
  periodDays: ["orbital_period", "koi_period", "pl_orbper"],
  stellarTeff: ["stellar_teff", "st_teff", "koi_steff"],
  disposition: ["disposition", "koi_disposition", "status", "koi_pdisposition"],
  method: ["discoverymethod", "disc_method", "pl_discmethod"],
  host: ["hostname", "kic", "tic", "kepid"],
  ra: ["ra", "ra_str", "koi_ra"],
  dec: ["dec", "dec_str", "koi_dec"],
  mass: ["pl_masse", "pl_massj", "koi_mass"],
  insolation: ["pl_insol", "koi_insol", "insolation_flux"],
  eccentricity: ["pl_orbeccen", "koi_eccen", "eccentricity"],
  distance: ["sy_dist", "st_dist", "distance"]
};

export function resolveCol(dfCols: string[], candidates: string[]): string | null {
  const lc = dfCols.map(c => c.toLowerCase());
  for (const cand of candidates) {
    const i = lc.indexOf(cand.toLowerCase());
    if (i >= 0) return dfCols[i];
  }
  return null;
}

export function resolveAllColumns(cols: string[]): Record<string, string | null> {
  return {
    planetName: resolveCol(cols, DEFAULT_COLS.planetName),
    radiusRe: resolveCol(cols, DEFAULT_COLS.radiusRe),
    periodDays: resolveCol(cols, DEFAULT_COLS.periodDays),
    stellarTeff: resolveCol(cols, DEFAULT_COLS.stellarTeff),
    disposition: resolveCol(cols, DEFAULT_COLS.disposition),
    method: resolveCol(cols, DEFAULT_COLS.method),
    host: resolveCol(cols, DEFAULT_COLS.host),
    ra: resolveCol(cols, DEFAULT_COLS.ra),
    dec: resolveCol(cols, DEFAULT_COLS.dec),
    mass: resolveCol(cols, DEFAULT_COLS.mass),
    insolation: resolveCol(cols, DEFAULT_COLS.insolation),
    eccentricity: resolveCol(cols, DEFAULT_COLS.eccentricity),
    distance: resolveCol(cols, DEFAULT_COLS.distance)
  };
}
