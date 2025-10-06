import { supabase } from '../lib/supabase';
import type { ExoplanetData, QueryFilter } from '../types';
import { getCachedQuery, setCachedQuery } from './queryCache';
import { analyzeExoplanetData, generateSimplifiedSummary } from './dataAnalyzer';

interface QueryResult {
  data: ExoplanetData[];
  summary: string;
  cached: boolean;
}

export async function executeEnhancedQuery(
  query: string,
  filters?: Partial<QueryFilter>
): Promise<QueryResult> {
  const cached = await getCachedQuery(query, filters);

  if (cached && cached.length > 0) {
    const analysis = analyzeExoplanetData(cached);
    return {
      data: cached,
      summary: generateSimplifiedSummary(analysis),
      cached: true
    };
  }

  const data = await fetchExoplanetData(filters);

  if (data.length > 0) {
    await setCachedQuery(query, filters, data);
  }

  const analysis = analyzeExoplanetData(data);

  return {
    data,
    summary: generateSimplifiedSummary(analysis),
    cached: false
  };
}

async function fetchExoplanetData(
  filters?: Partial<QueryFilter>
): Promise<ExoplanetData[]> {
  const allData: ExoplanetData[] = [];

  const missions = filters?.mission || ['Kepler', 'TESS', 'K2'];

  if (missions.includes('Kepler')) {
    const keplerData = await fetchKeplerData(filters);
    allData.push(...keplerData);
  }

  if (missions.includes('TESS')) {
    const tessData = await fetchTESSData(filters);
    allData.push(...tessData);
  }

  if (missions.includes('K2')) {
    const k2Data = await fetchK2Data(filters);
    allData.push(...k2Data);
  }

  return allData;
}

async function fetchKeplerData(filters?: Partial<QueryFilter>): Promise<ExoplanetData[]> {
  try {
    let query = supabase.from('kepler_objects').select('*');

    if (filters?.disposition && filters.disposition.length > 0) {
      query = query.in('disposition', filters.disposition);
    }

    if (filters?.radius && filters.radius.length === 2) {
      query = query.gte('radius', filters.radius[0]).lte('radius', filters.radius[1]);
    }

    if (filters?.period && filters.period.length === 2) {
      query = query.gte('period', filters.period[0]).lte('period', filters.period[1]);
    }

    if (filters?.equilibrium_temp && filters.equilibrium_temp.length === 2) {
      query = query.gte('equilibrium_temp', filters.equilibrium_temp[0])
                   .lte('equilibrium_temp', filters.equilibrium_temp[1]);
    }

    if (filters?.distance && filters.distance.length === 2) {
      query = query.gte('distance', filters.distance[0]).lte('distance', filters.distance[1]);
    }

    if (filters?.snr) {
      query = query.gte('snr', filters.snr);
    }

    query = query.limit(filters?.limit || 1000);

    const { data, error } = await query;

    if (error) {
      console.error('Kepler query error:', error);
      return [];
    }

    return (data || []).map(planet => ({
      name: planet.kepler_name || planet.koi_name,
      mission: 'Kepler',
      disposition: planet.disposition,
      period: planet.period,
      radius: planet.radius,
      equilibrium_temp: planet.equilibrium_temp,
      insolation_flux: planet.insolation_flux,
      transit_depth: planet.transit_depth,
      transit_duration: planet.transit_duration,
      snr: planet.snr,
      star_temp: planet.star_temp,
      star_radius: planet.star_radius,
      star_mass: planet.star_mass,
      distance: planet.distance,
      ra: planet.ra,
      dec: planet.dec
    }));
  } catch (error) {
    console.error('Kepler fetch error:', error);
    return [];
  }
}

async function fetchTESSData(filters?: Partial<QueryFilter>): Promise<ExoplanetData[]> {
  try {
    let query = supabase.from('tess_objects').select('*');

    if (filters?.disposition && filters.disposition.length > 0) {
      const tessDispositions = filters.disposition.map(d => {
        if (d === 'CONFIRMED') return 'PC';
        if (d === 'CANDIDATE') return 'PC';
        if (d === 'FALSE POSITIVE') return 'FP';
        return d;
      });
      query = query.in('tfopwg_disposition', tessDispositions);
    }

    if (filters?.radius && filters.radius.length === 2) {
      query = query.gte('radius', filters.radius[0]).lte('radius', filters.radius[1]);
    }

    if (filters?.period && filters.period.length === 2) {
      query = query.gte('period', filters.period[0]).lte('period', filters.period[1]);
    }

    if (filters?.equilibrium_temp && filters.equilibrium_temp.length === 2) {
      query = query.gte('equilibrium_temp', filters.equilibrium_temp[0])
                   .lte('equilibrium_temp', filters.equilibrium_temp[1]);
    }

    if (filters?.distance && filters.distance.length === 2) {
      query = query.gte('distance', filters.distance[0]).lte('distance', filters.distance[1]);
    }

    if (filters?.snr) {
      query = query.gte('snr', filters.snr);
    }

    query = query.limit(filters?.limit || 1000);

    const { data, error } = await query;

    if (error) {
      console.error('TESS query error:', error);
      return [];
    }

    return (data || []).map(planet => ({
      name: planet.toi_name,
      mission: 'TESS',
      disposition: planet.tfopwg_disposition === 'PC' ? 'CONFIRMED' : planet.tfopwg_disposition === 'FP' ? 'FALSE POSITIVE' : 'CANDIDATE',
      period: planet.period,
      radius: planet.radius,
      equilibrium_temp: planet.equilibrium_temp,
      insolation_flux: planet.insolation_flux,
      transit_depth: planet.transit_depth,
      transit_duration: planet.transit_duration,
      snr: planet.snr,
      star_temp: planet.star_temp,
      star_radius: planet.star_radius,
      star_mass: planet.star_mass,
      distance: planet.distance,
      ra: planet.ra,
      dec: planet.dec
    }));
  } catch (error) {
    console.error('TESS fetch error:', error);
    return [];
  }
}

async function fetchK2Data(filters?: Partial<QueryFilter>): Promise<ExoplanetData[]> {
  try {
    let query = supabase.from('k2_objects').select('*');

    if (filters?.disposition && filters.disposition.length > 0) {
      query = query.in('archive_disposition', filters.disposition);
    }

    if (filters?.radius && filters.radius.length === 2) {
      query = query.gte('radius', filters.radius[0]).lte('radius', filters.radius[1]);
    }

    if (filters?.period && filters.period.length === 2) {
      query = query.gte('period', filters.period[0]).lte('period', filters.period[1]);
    }

    if (filters?.equilibrium_temp && filters.equilibrium_temp.length === 2) {
      query = query.gte('equilibrium_temp', filters.equilibrium_temp[0])
                   .lte('equilibrium_temp', filters.equilibrium_temp[1]);
    }

    if (filters?.distance && filters.distance.length === 2) {
      query = query.gte('distance', filters.distance[0]).lte('distance', filters.distance[1]);
    }

    if (filters?.snr) {
      query = query.gte('snr', filters.snr);
    }

    query = query.limit(filters?.limit || 1000);

    const { data, error } = await query;

    if (error) {
      console.error('K2 query error:', error);
      return [];
    }

    return (data || []).map(planet => ({
      name: planet.planet_name || planet.epic_id,
      mission: 'K2',
      disposition: planet.archive_disposition,
      period: planet.period,
      radius: planet.radius,
      equilibrium_temp: planet.equilibrium_temp,
      insolation_flux: planet.insolation_flux,
      transit_depth: planet.transit_depth,
      transit_duration: planet.transit_duration,
      snr: planet.snr,
      star_temp: planet.star_temp,
      star_radius: planet.star_radius,
      star_mass: planet.star_mass,
      distance: planet.distance,
      ra: planet.ra,
      dec: planet.dec
    }));
  } catch (error) {
    console.error('K2 fetch error:', error);
    return [];
  }
}

export async function searchPlanetByName(name: string): Promise<ExoplanetData | null> {
  const normalizedName = name.trim().toLowerCase();

  const keplerResult = await supabase
    .from('kepler_objects')
    .select('*')
    .or(`kepler_name.ilike.%${normalizedName}%,koi_name.ilike.%${normalizedName}%`)
    .limit(1)
    .maybeSingle();

  if (keplerResult.data) {
    const planet = keplerResult.data;
    return {
      name: planet.kepler_name || planet.koi_name,
      mission: 'Kepler',
      disposition: planet.disposition,
      period: planet.period,
      radius: planet.radius,
      equilibrium_temp: planet.equilibrium_temp,
      insolation_flux: planet.insolation_flux,
      transit_depth: planet.transit_depth,
      transit_duration: planet.transit_duration,
      snr: planet.snr,
      star_temp: planet.star_temp,
      star_radius: planet.star_radius,
      star_mass: planet.star_mass,
      distance: planet.distance,
      ra: planet.ra,
      dec: planet.dec
    };
  }

  const tessResult = await supabase
    .from('tess_objects')
    .select('*')
    .ilike('toi_name', `%${normalizedName}%`)
    .limit(1)
    .maybeSingle();

  if (tessResult.data) {
    const planet = tessResult.data;
    return {
      name: planet.toi_name,
      mission: 'TESS',
      disposition: planet.tfopwg_disposition === 'PC' ? 'CONFIRMED' : planet.tfopwg_disposition === 'FP' ? 'FALSE POSITIVE' : 'CANDIDATE',
      period: planet.period,
      radius: planet.radius,
      equilibrium_temp: planet.equilibrium_temp,
      insolation_flux: planet.insolation_flux,
      transit_depth: planet.transit_depth,
      transit_duration: planet.transit_duration,
      snr: planet.snr,
      star_temp: planet.star_temp,
      star_radius: planet.star_radius,
      star_mass: planet.star_mass,
      distance: planet.distance,
      ra: planet.ra,
      dec: planet.dec
    };
  }

  const k2Result = await supabase
    .from('k2_objects')
    .select('*')
    .or(`planet_name.ilike.%${normalizedName}%,epic_id.ilike.%${normalizedName}%`)
    .limit(1)
    .maybeSingle();

  if (k2Result.data) {
    const planet = k2Result.data;
    return {
      name: planet.planet_name || planet.epic_id,
      mission: 'K2',
      disposition: planet.archive_disposition,
      period: planet.period,
      radius: planet.radius,
      equilibrium_temp: planet.equilibrium_temp,
      insolation_flux: planet.insolation_flux,
      transit_depth: planet.transit_depth,
      transit_duration: planet.transit_duration,
      snr: planet.snr,
      star_temp: planet.star_temp,
      star_radius: planet.star_radius,
      star_mass: planet.star_mass,
      distance: planet.distance,
      ra: planet.ra,
      dec: planet.dec
    };
  }

  return null;
}
