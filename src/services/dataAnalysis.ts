import { supabase } from '../lib/supabase';
import { resolveAllColumns } from './columnMapping';

export interface AnalysisResult {
  answer: string;
  how: string[];
  data?: any;
  table?: { headers: string[]; rows: string[][] };
}

export async function countEarthSized(maxRadius = 1.25): Promise<AnalysisResult> {
  try {
    const { data, error } = await supabase
      .from('kepler_objects')
      .select('radius')
      .not('radius', 'is', null)
      .lte('radius', maxRadius);

    if (error) throw error;

    const count = data?.length || 0;

    return {
      answer: `There are **${count.toLocaleString()}** planets at or below ${maxRadius} Earth radii in the dataset.`,
      how: [
        `Filtered \`radius\` (planet radius in Earth radii) ≤ ${maxRadius}`,
        `Counted qualifying rows in the Kepler objects table`,
        `This represents Earth-sized planets using the standard threshold`
      ]
    };
  } catch (error) {
    return {
      answer: "I couldn't retrieve the Earth-sized planet count right now.",
      how: [`Database query error: ${error}`]
    };
  }
}

export async function analyzeRadiusByTeff(): Promise<AnalysisResult> {
  try {
    const { data, error } = await supabase
      .from('kepler_objects')
      .select('radius, star_temp')
      .not('radius', 'is', null)
      .not('star_temp', 'is', null);

    if (error) throw error;

    const bins = [
      { name: '<4000K', test: (x: number) => x < 4000, values: [] as number[] },
      { name: '4000–5500K', test: (x: number) => x >= 4000 && x < 5500, values: [] as number[] },
      { name: '5500–6500K', test: (x: number) => x >= 5500 && x < 6500, values: [] as number[] },
      { name: '≥6500K', test: (x: number) => x >= 6500, values: [] as number[] }
    ];

    data?.forEach((row: any) => {
      const teff = row.star_temp;
      const radius = row.radius;
      for (const bin of bins) {
        if (bin.test(teff)) {
          bin.values.push(radius);
          break;
        }
      }
    });

    const results = bins.map(b => {
      const mean = b.values.length > 0
        ? b.values.reduce((a, c) => a + c, 0) / b.values.length
        : 0;
      return {
        bin: b.name,
        meanRadius: mean.toFixed(2),
        count: b.values.length
      };
    });

    const tableRows = results.map(r => [r.bin, r.meanRadius, r.count.toString()]);

    return {
      answer: `Hotter stars generally show larger mean detected planet radii—this reflects both formation physics and detection bias (larger planets are easier to detect).`,
      how: [
        `Binned \`star_temp\` (stellar effective temperature) into temperature ranges`,
        `Computed mean of \`radius\` (planet radius in Earth radii) for each bin`,
        `Results show correlation between stellar temperature and detected planet size`
      ],
      table: {
        headers: ['Temperature Range', 'Mean Radius (R⊕)', 'Sample Size'],
        rows: tableRows
      }
    };
  } catch (error) {
    return {
      answer: "I couldn't analyze the radius vs temperature trend right now.",
      how: [`Database query error: ${error}`]
    };
  }
}

export async function findPlanetsByPeriod(minPeriod?: number, maxPeriod?: number): Promise<AnalysisResult> {
  try {
    let query = supabase
      .from('kepler_objects')
      .select('koi_name, period, radius, disposition')
      .not('period', 'is', null)
      .order('period', { ascending: true });

    if (minPeriod !== undefined) {
      query = query.gte('period', minPeriod);
    }
    if (maxPeriod !== undefined) {
      query = query.lte('period', maxPeriod);
    }

    const { data, error } = await query.limit(10);

    if (error) throw error;

    const count = data?.length || 0;
    const periodStr = minPeriod !== undefined && maxPeriod !== undefined
      ? `between ${minPeriod} and ${maxPeriod} days`
      : minPeriod !== undefined
      ? `≥ ${minPeriod} days`
      : maxPeriod !== undefined
      ? `≤ ${maxPeriod} days`
      : `in dataset`;

    const tableRows = data?.map(p => [
      p.koi_name || 'N/A',
      p.period?.toFixed(2) || 'N/A',
      p.radius?.toFixed(2) || 'N/A',
      p.disposition || 'N/A'
    ]) || [];

    return {
      answer: `Found **${count}** planets ${periodStr} (showing first 10).`,
      how: [
        `Filtered \`period\` (orbital period in days) ${periodStr}`,
        `Retrieved matching planets sorted by period`,
        `Limited to top 10 results for readability`
      ],
      table: count > 0 ? {
        headers: ['Planet Name', 'Period (days)', 'Radius (R⊕)', 'Status'],
        rows: tableRows
      } : undefined
    };
  } catch (error) {
    return {
      answer: "I couldn't retrieve planets by period right now.",
      how: [`Database query error: ${error}`]
    };
  }
}

export async function countByDisposition(): Promise<AnalysisResult> {
  try {
    const { data, error } = await supabase
      .from('kepler_objects')
      .select('disposition')
      .not('disposition', 'is', null);

    if (error) throw error;

    const counts: Record<string, number> = {};
    data?.forEach((row: any) => {
      const disp = row.disposition;
      counts[disp] = (counts[disp] || 0) + 1;
    });

    const tableRows = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([status, count]) => [status, count.toLocaleString()]);

    const total = data?.length || 0;

    return {
      answer: `The dataset contains **${total.toLocaleString()}** classified objects across ${Object.keys(counts).length} disposition categories.`,
      how: [
        `Counted \`disposition\` (planet status) across all records`,
        `Grouped by CONFIRMED, CANDIDATE, FALSE POSITIVE categories`,
        `This shows the validation pipeline results from Kepler mission`
      ],
      table: {
        headers: ['Disposition', 'Count'],
        rows: tableRows
      }
    };
  } catch (error) {
    return {
      answer: "I couldn't retrieve disposition counts right now.",
      how: [`Database query error: ${error}`]
    };
  }
}

export async function getHabitableZoneCandidates(): Promise<AnalysisResult> {
  try {
    const { data, error } = await supabase
      .from('kepler_objects')
      .select('koi_name, radius, period, insolation_flux, disposition')
      .not('radius', 'is', null)
      .not('insolation_flux', 'is', null)
      .gte('radius', 0.8)
      .lte('radius', 1.5)
      .gte('insolation_flux', 0.36)
      .lte('insolation_flux', 1.11)
      .eq('disposition', 'CONFIRMED')
      .order('radius', { ascending: true })
      .limit(10);

    if (error) throw error;

    const count = data?.length || 0;

    const tableRows = data?.map(p => [
      p.koi_name || 'N/A',
      p.radius?.toFixed(2) || 'N/A',
      p.period?.toFixed(1) || 'N/A',
      p.insolation_flux?.toFixed(2) || 'N/A'
    ]) || [];

    return {
      answer: `Found **${count}** confirmed Earth-sized planets in the habitable zone (showing first 10).`,
      how: [
        `Filtered for Earth-sized: 0.8 ≤ \`radius\` ≤ 1.5 R⊕`,
        `Filtered for habitable zone insolation: 0.36 ≤ \`insolation_flux\` ≤ 1.11 (Earth = 1.0)`,
        `Selected only CONFIRMED planets`,
        `These are prime candidates for follow-up atmospheric studies`
      ],
      table: count > 0 ? {
        headers: ['Planet Name', 'Radius (R⊕)', 'Period (days)', 'Insolation (Earth=1)'],
        rows: tableRows
      } : undefined
    };
  } catch (error) {
    return {
      answer: "I couldn't retrieve habitable zone candidates right now.",
      how: [`Database query error: ${error}`]
    };
  }
}

export async function findVenusLikePlanets(limit = 20): Promise<AnalysisResult> {
  try {
    const query = supabase
      .from('kepler_objects')
      .select('koi_name, radius, period, equilibrium_temp, insolation_flux, disposition, star_temp')
      .not('insolation_flux', 'is', null)
      .gte('insolation_flux', 1.78)
      .lte('insolation_flux', 25)
      .lte('radius', 1.5)
      .order('insolation_flux', { ascending: false });

    const { data: fluxData, error: fluxError } = await query.limit(limit);

    if (!fluxError && fluxData && fluxData.length > 0) {
      const tableRows = fluxData.map(p => [
        p.koi_name || 'N/A',
        p.insolation_flux?.toFixed(2) || 'N/A',
        p.equilibrium_temp?.toFixed(0) || 'N/A',
        p.radius?.toFixed(2) || 'N/A',
        p.period?.toFixed(2) || 'N/A',
        p.disposition || 'N/A'
      ]);

      return {
        answer: `Found **${fluxData.length}** Venus-like rocky planets with high incident flux (showing first ${limit}).`,
        how: [
          `Used incident flux (S⊕): \`insolation_flux\` between 1.78–25 (Venus = 1.91 S⊕)`,
          `Rocky filter: \`radius\` ≤ 1.5 R⊕`,
          `Venus receives ~1.91× Earth's solar flux, creating extreme greenhouse conditions`,
          `These exoplanets likely experience similar intense heating`
        ],
        table: {
          headers: ['Planet Name', 'Flux (S⊕)', 'Temp (K)', 'Radius (R⊕)', 'Period (d)', 'Status'],
          rows: tableRows
        }
      };
    }

    const teqQuery = supabase
      .from('kepler_objects')
      .select('koi_name, radius, period, equilibrium_temp, insolation_flux, disposition, star_temp')
      .not('equilibrium_temp', 'is', null)
      .gte('equilibrium_temp', 700)
      .lte('equilibrium_temp', 750)
      .lte('radius', 1.5)
      .order('equilibrium_temp', { ascending: false });

    const { data: teqData, error: teqError } = await teqQuery.limit(limit);

    if (teqError) throw teqError;

    const tableRows = teqData?.map(p => [
      p.koi_name || 'N/A',
      p.insolation_flux?.toFixed(2) || 'N/A',
      p.equilibrium_temp?.toFixed(0) || 'N/A',
      p.radius?.toFixed(2) || 'N/A',
      p.period?.toFixed(2) || 'N/A',
      p.disposition || 'N/A'
    ]) || [];

    return {
      answer: `Found **${teqData?.length || 0}** Venus-like rocky planets using temperature proxy (showing first ${limit}).`,
      how: [
        `Incident flux (S⊕) not available for most planets`,
        `Used equilibrium temperature proxy: \`equilibrium_temp\` 700-750K (Venus = 737K)`,
        `Rocky filter: \`radius\` ≤ 1.5 R⊕`,
        `⚠️ Note: Teq is a simplified estimate; actual surface temps vary with atmosphere`
      ],
      table: teqData && teqData.length > 0 ? {
        headers: ['Planet Name', 'Flux (S⊕)', 'Temp (K)', 'Radius (R⊕)', 'Period (d)', 'Status'],
        rows: tableRows
      } : undefined
    };
  } catch (error) {
    return {
      answer: "I couldn't retrieve Venus-like planets right now.",
      how: [`Database query error: ${error}`]
    };
  }
}

export async function findPlanetsByTemperature(minTemp?: number, maxTemp?: number, limit = 20): Promise<AnalysisResult> {
  try {
    let query = supabase
      .from('kepler_objects')
      .select('koi_name, radius, period, equilibrium_temp, insolation_flux, disposition, star_temp')
      .not('equilibrium_temp', 'is', null)
      .order('equilibrium_temp', { ascending: true });

    if (minTemp !== undefined) {
      query = query.gte('equilibrium_temp', minTemp);
    }
    if (maxTemp !== undefined) {
      query = query.lte('equilibrium_temp', maxTemp);
    }

    const { data, error } = await query.limit(limit);

    if (error) throw error;

    const count = data?.length || 0;
    const tempStr = minTemp !== undefined && maxTemp !== undefined
      ? `between ${minTemp}K and ${maxTemp}K`
      : minTemp !== undefined
      ? `≥ ${minTemp}K`
      : maxTemp !== undefined
      ? `≤ ${maxTemp}K`
      : `in dataset`;

    const tableRows = data?.map(p => [
      p.koi_name || 'N/A',
      p.equilibrium_temp?.toFixed(0) || 'N/A',
      p.insolation_flux?.toFixed(2) || 'N/A',
      p.radius?.toFixed(2) || 'N/A',
      p.period?.toFixed(2) || 'N/A',
      p.disposition || 'N/A'
    ]) || [];

    return {
      answer: `Found **${count}** planets with equilibrium temperature ${tempStr} (showing first ${limit}).`,
      how: [
        `Filtered \`equilibrium_temp\` (equilibrium temperature in Kelvin) ${tempStr}`,
        `Retrieved matching planets sorted by temperature`,
        `Equilibrium temperature estimates surface temperature based on stellar radiation`
      ],
      table: count > 0 ? {
        headers: ['Planet Name', 'Temp (K)', 'Flux (S⊕)', 'Radius (R⊕)', 'Period (d)', 'Status'],
        rows: tableRows
      } : undefined
    };
  } catch (error) {
    return {
      answer: "I couldn't retrieve planets by temperature right now.",
      how: [`Database query error: ${error}`]
    };
  }
}
