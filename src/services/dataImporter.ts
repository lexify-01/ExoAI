import { supabase } from '../lib/supabase';
import { loadCSVData } from './csvParser';

export async function importAllData(): Promise<{
  success: boolean;
  keplerCount: number;
  tessCount: number;
  k2Count: number;
  errors: string[];
}> {
  const errors: string[] = [];
  let keplerCount = 0;
  let tessCount = 0;
  let k2Count = 0;

  try {
    console.log('Loading Kepler cumulative data...');
    const keplerData = await loadCSVData('/src/data/cumulative_2025.10.04_10.49.29.csv');
    console.log(`Parsed ${keplerData.rows.length} Kepler rows`);

    const keplerObjects = keplerData.rows
      .filter(row => row.kepoi_name) // Filter out rows with null koi_name
      .map(row => ({
        koi_name: row.kepoi_name as string,
        kepler_name: (row.kepler_name as string) || null,
        disposition: (row.koi_disposition as string) || 'UNKNOWN',
      period: row.koi_period as number || null,
      period_err: row.koi_period_err1 as number || null,
      radius: row.koi_prad as number || null,
      radius_err: row.koi_prad_err1 as number || null,
      equilibrium_temp: row.koi_teq as number || null,
      insolation_flux: row.koi_insol as number || null,
      transit_depth: row.koi_depth as number || null,
      transit_duration: row.koi_duration as number || null,
      snr: row.koi_model_snr as number || null,
      star_temp: row.koi_steff as number || null,
      star_radius: row.koi_srad as number || null,
      star_mass: null,
      distance: null,
      ra: row.ra as number || null,
      dec: row.dec as number || null,
      data_source: 'NASA Exoplanet Archive - Kepler Cumulative',
      last_updated: new Date().toISOString()
    }))
      .filter((obj, index, self) =>
        index === self.findIndex(o => o.koi_name === obj.koi_name)
      );

    const batchSize = 500;
    for (let i = 0; i < keplerObjects.length; i += batchSize) {
      const batch = keplerObjects.slice(i, i + batchSize);
      const { error } = await supabase
        .from('kepler_objects')
        .upsert(batch, { onConflict: 'koi_name' });

      if (error) {
        errors.push(`Kepler batch ${i / batchSize + 1}: ${error.message}`);
        console.error('Kepler insert error:', error);
      } else {
        keplerCount += batch.length;
      }
    }

    console.log(`Imported ${keplerCount} Kepler objects`);
  } catch (error) {
    errors.push(`Kepler: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Kepler import error:', error);
  }

  try {
    console.log('Loading TESS TOI data...');
    const tessData = await loadCSVData('/src/data/TOI_2025.10.04_10.50.26.csv');
    console.log(`Parsed ${tessData.rows.length} TESS rows`);

    const tessObjects = tessData.rows
      .filter(row => row.toi) // Filter out rows with no TOI number
      .map(row => ({
        toi_name: `TOI-${row.toi}`,
        tic_id: row.tid ? String(row.tid) : null,
        tfopwg_disposition: (row.tfopwg_disp as string) || 'UNKNOWN',
      period: row.pl_orbper as number || null,
      period_err: row.pl_orbpererr1 as number || null,
      radius: row.pl_rade as number || null,
      radius_err: row.pl_radeerr1 as number || null,
      equilibrium_temp: row.pl_eqt as number || null,
      insolation_flux: row.pl_insol as number || null,
      transit_depth: row.pl_trandep as number || null,
      transit_duration: row.pl_trandurh as number || null,
      snr: null,
      star_temp: row.st_teff as number || null,
      star_radius: row.st_rad as number || null,
      star_mass: null,
      distance: row.st_dist as number || null,
      ra: row.ra as number || null,
      dec: row.dec as number || null,
      data_source: 'NASA Exoplanet Archive - TESS TOI',
      last_updated: new Date().toISOString()
    }))
      .filter((obj, index, self) =>
        index === self.findIndex(o => o.toi_name === obj.toi_name)
      );

    const batchSize = 500;
    for (let i = 0; i < tessObjects.length; i += batchSize) {
      const batch = tessObjects.slice(i, i + batchSize);
      const { error } = await supabase
        .from('tess_objects')
        .upsert(batch, { onConflict: 'toi_name' });

      if (error) {
        errors.push(`TESS batch ${i / batchSize + 1}: ${error.message}`);
        console.error('TESS insert error:', error);
      } else {
        tessCount += batch.length;
      }
    }

    console.log(`Imported ${tessCount} TESS objects`);
  } catch (error) {
    errors.push(`TESS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('TESS import error:', error);
  }

  try {
    console.log('Loading K2 data...');
    const k2Data = await loadCSVData('/src/data/k2pandc_2025.10.04_10.50.51.csv');
    console.log(`Parsed ${k2Data.rows.length} K2 rows`);

    const k2Objects = k2Data.rows
      .map(row => ({
        epic_id: (row.pl_name as string) || `EPIC-${row.hostname}`,
        planet_name: (row.pl_name as string) || null,
        archive_disposition: (row.disposition as string) || 'UNKNOWN',
        period: row.pl_orbper as number || null,
        period_err: row.pl_orbpererr1 as number || null,
        radius: row.pl_rade as number || null,
        radius_err: row.pl_radeerr1 as number || null,
        equilibrium_temp: row.pl_eqt as number || null,
        insolation_flux: row.pl_insol as number || null,
        transit_depth: null,
        transit_duration: null,
        snr: null,
        star_temp: row.st_teff as number || null,
        star_radius: row.st_rad as number || null,
        star_mass: row.st_mass as number || null,
        distance: row.sy_dist as number || null,
        ra: row.ra as number || null,
        dec: row.dec as number || null,
        data_source: 'NASA Exoplanet Archive - K2',
        last_updated: new Date().toISOString()
      }))
      .filter((obj, index, self) =>
        index === self.findIndex(o => o.epic_id === obj.epic_id)
      );

    const batchSize = 500;
    for (let i = 0; i < k2Objects.length; i += batchSize) {
      const batch = k2Objects.slice(i, i + batchSize);
      const { error } = await supabase
        .from('k2_objects')
        .upsert(batch, { onConflict: 'epic_id' });

      if (error) {
        errors.push(`K2 batch ${i / batchSize + 1}: ${error.message}`);
        console.error('K2 insert error:', error);
      } else {
        k2Count += batch.length;
      }
    }

    console.log(`Imported ${k2Count} K2 objects`);
  } catch (error) {
    errors.push(`K2: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('K2 import error:', error);
  }

  return {
    success: keplerCount > 0 || tessCount > 0 || k2Count > 0,
    keplerCount,
    tessCount,
    k2Count,
    errors
  };
}
