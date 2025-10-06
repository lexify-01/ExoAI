import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function parseCSV(text: string): any[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].split(',').map(h => h.trim());
  const rows: any[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.startsWith('#')) continue;
    
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let j = 0; j < line.length; j++) {
      const char = line[j];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    
    if (values.length === headers.length) {
      const row: any = {};
      for (let j = 0; j < headers.length; j++) {
        const value = values[j];
        row[headers[j]] = value === '' || value === 'null' ? null : value;
      }
      rows.push(row);
    }
  }
  
  return rows;
}

function safeFloat(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = parseFloat(val);
  return isNaN(num) ? null : num;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);
    const dataset = url.searchParams.get('dataset') || 'all';

    let keplerCount = 0;
    let tessCount = 0;
    let k2Count = 0;
    const errors: string[] = [];

    // Fetch Kepler Cumulative data
    if (dataset === 'all' || dataset === 'kepler') {
      console.log('Downloading Kepler CSV from NASA...');
      
      try {
        const keplerUrl = 'https://exoplanetarchive.ipac.caltech.edu/cgi-bin/TblView/nph-tblView?app=ExoTbls&config=cumulative';
        
        const keplerResponse = await fetch(keplerUrl, {
          headers: { 
            'User-Agent': 'ExoGPT/1.0',
            'Accept': 'text/csv,text/plain,*/*'
          },
          signal: AbortSignal.timeout(120000)
        });
        
        if (!keplerResponse.ok) {
          throw new Error(`HTTP ${keplerResponse.status}: ${keplerResponse.statusText}`);
        }

        const csvText = await keplerResponse.text();
        console.log(`Downloaded ${csvText.length} bytes of Kepler data`);
        
        const keplerData = parseCSV(csvText);
        console.log(`Parsed ${keplerData.length} Kepler objects`);

        const keplerObjects = keplerData.map(row => ({
          koi_name: row.kepoi_name || row['kepoi_name'] || `KOI-${row.kepid || row['kepid']}`,
          kepler_name: row.kepler_name || row['kepler_name'] || null,
          disposition: row.koi_disposition || row['koi_disposition'] || 'UNKNOWN',
          period: safeFloat(row.koi_period || row['koi_period']),
          period_err: safeFloat(row.koi_period_err1 || row['koi_period_err1']),
          radius: safeFloat(row.koi_prad || row['koi_prad']),
          radius_err: safeFloat(row.koi_prad_err1 || row['koi_prad_err1']),
          equilibrium_temp: safeFloat(row.koi_teq || row['koi_teq']),
          insolation_flux: safeFloat(row.koi_insol || row['koi_insol']),
          transit_depth: safeFloat(row.koi_depth || row['koi_depth']),
          transit_duration: safeFloat(row.koi_duration || row['koi_duration']),
          snr: safeFloat(row.koi_model_snr || row['koi_model_snr']),
          star_temp: safeFloat(row.koi_steff || row['koi_steff']),
          star_radius: safeFloat(row.koi_srad || row['koi_srad']),
          star_mass: safeFloat(row.koi_smass || row['koi_smass']),
          distance: safeFloat(row.sy_dist || row['sy_dist']),
          ra: safeFloat(row.ra),
          dec: safeFloat(row.dec),
          data_source: 'NASA Exoplanet Archive - Kepler',
          last_updated: new Date().toISOString()
        })).filter(obj => obj.koi_name && !obj.koi_name.includes('undefined'));

        console.log(`Filtered to ${keplerObjects.length} valid Kepler objects`);

        if (keplerObjects.length > 0) {
          const batchSize = 500;
          for (let i = 0; i < keplerObjects.length; i += batchSize) {
            const batch = keplerObjects.slice(i, i + batchSize);
            const { error } = await supabase
              .from('kepler_objects')
              .upsert(batch, { onConflict: 'koi_name' });
            
            if (error) {
              console.error(`Kepler batch ${i} error:`, error);
              errors.push(`Kepler batch ${i}: ${error.message}`);
            } else {
              keplerCount += batch.length;
            }
          }
          console.log(`Inserted ${keplerCount} Kepler objects`);
        }
      } catch (error) {
        console.error('Kepler error:', error);
        errors.push(`Kepler: ${error.message}`);
      }
    }

    // Fetch TESS TOI data
    if (dataset === 'all' || dataset === 'tess') {
      console.log('Downloading TESS CSV from NASA...');
      
      try {
        const tessUrl = 'https://exoplanetarchive.ipac.caltech.edu/cgi-bin/TblView/nph-tblView?app=ExoTbls&config=TOI';
        
        const tessResponse = await fetch(tessUrl, {
          headers: { 
            'User-Agent': 'ExoGPT/1.0',
            'Accept': 'text/csv,text/plain,*/*'
          },
          signal: AbortSignal.timeout(120000)
        });
        
        if (!tessResponse.ok) {
          throw new Error(`HTTP ${tessResponse.status}: ${tessResponse.statusText}`);
        }

        const csvText = await tessResponse.text();
        console.log(`Downloaded ${csvText.length} bytes of TESS data`);
        
        const tessData = parseCSV(csvText);
        console.log(`Parsed ${tessData.length} TESS objects`);

        const tessObjects = tessData.map(row => ({
          toi_name: (row.toi || row['TOI']) ? `TOI-${row.toi || row['TOI']}` : null,
          tic_id: (row.tid || row['TIC ID']) ? String(row.tid || row['TIC ID']) : null,
          tfopwg_disposition: row.tfopwg_disp || row['TFOPWG Disposition'] || 'UNKNOWN',
          period: safeFloat(row.pl_orbper || row['Orbital Period (days)']),
          period_err: safeFloat(row.pl_orbpererr1 || row['Orbital Period (days) err']),
          radius: safeFloat(row.pl_rade || row['Planet Radius (R_Earth)']),
          radius_err: safeFloat(row.pl_radeerr1 || row['Planet Radius (R_Earth) err']),
          equilibrium_temp: safeFloat(row.pl_eqt || row['Equilibrium Temperature (K)']),
          insolation_flux: safeFloat(row.pl_insol || row['Insolation Flux (Earth flux)']),
          transit_depth: safeFloat(row.pl_trandep || row['Transit Depth (ppm)']),
          transit_duration: safeFloat(row.pl_trandurh || row['Transit Duration (hours)']),
          snr: null,
          star_temp: safeFloat(row.st_teff || row['Stellar Eff Temperature (K)']),
          star_radius: safeFloat(row.st_rad || row['Stellar Radius (R_Sun)']),
          star_mass: safeFloat(row.st_mass || row['Stellar Mass (M_Sun)']),
          distance: safeFloat(row.st_dist || row['Stellar Distance (pc)']),
          ra: safeFloat(row.ra || row['RA']),
          dec: safeFloat(row.dec || row['Dec']),
          data_source: 'NASA Exoplanet Archive - TESS',
          last_updated: new Date().toISOString()
        })).filter(obj => obj.toi_name);

        console.log(`Filtered to ${tessObjects.length} valid TESS objects`);

        if (tessObjects.length > 0) {
          const batchSize = 500;
          for (let i = 0; i < tessObjects.length; i += batchSize) {
            const batch = tessObjects.slice(i, i + batchSize);
            const { error } = await supabase
              .from('tess_objects')
              .upsert(batch, { onConflict: 'toi_name' });
            
            if (error) {
              console.error(`TESS batch ${i} error:`, error);
              errors.push(`TESS batch ${i}: ${error.message}`);
            } else {
              tessCount += batch.length;
            }
          }
          console.log(`Inserted ${tessCount} TESS objects`);
        }
      } catch (error) {
        console.error('TESS error:', error);
        errors.push(`TESS: ${error.message}`);
      }
    }

    // Fetch K2 data
    if (dataset === 'all' || dataset === 'k2') {
      console.log('Downloading K2 CSV from NASA...');
      
      try {
        const k2Url = 'https://exoplanetarchive.ipac.caltech.edu/cgi-bin/TblView/nph-tblView?app=ExoTbls&config=k2pandc';
        
        const k2Response = await fetch(k2Url, {
          headers: { 
            'User-Agent': 'ExoGPT/1.0',
            'Accept': 'text/csv,text/plain,*/*'
          },
          signal: AbortSignal.timeout(120000)
        });
        
        if (!k2Response.ok) {
          throw new Error(`HTTP ${k2Response.status}: ${k2Response.statusText}`);
        }

        const csvText = await k2Response.text();
        console.log(`Downloaded ${csvText.length} bytes of K2 data`);
        
        const k2Data = parseCSV(csvText);
        console.log(`Parsed ${k2Data.length} K2 objects`);

        const k2Objects = k2Data.map(row => ({
          epic_id: row.pl_name || row['pl_name'] || row.epic_name || `EPIC-${row.hostname || row['hostname']}`,
          planet_name: row.pl_name || row['pl_name'] || null,
          archive_disposition: row.disposition || row['disposition'] || 'UNKNOWN',
          period: safeFloat(row.pl_orbper || row['pl_orbper']),
          period_err: safeFloat(row.pl_orbpererr1 || row['pl_orbpererr1']),
          radius: safeFloat(row.pl_rade || row['pl_rade']),
          radius_err: safeFloat(row.pl_radeerr1 || row['pl_radeerr1']),
          equilibrium_temp: safeFloat(row.pl_eqt || row['pl_eqt']),
          insolation_flux: safeFloat(row.pl_insol || row['pl_insol']),
          transit_depth: null,
          transit_duration: null,
          snr: null,
          star_temp: safeFloat(row.st_teff || row['st_teff']),
          star_radius: safeFloat(row.st_rad || row['st_rad']),
          star_mass: safeFloat(row.st_mass || row['st_mass']),
          distance: safeFloat(row.sy_dist || row['sy_dist']),
          ra: safeFloat(row.ra),
          dec: safeFloat(row.dec),
          data_source: 'NASA Exoplanet Archive - K2',
          last_updated: new Date().toISOString()
        })).filter(obj => obj.epic_id && !obj.epic_id.includes('undefined'));

        console.log(`Filtered to ${k2Objects.length} valid K2 objects`);

        if (k2Objects.length > 0) {
          const batchSize = 500;
          for (let i = 0; i < k2Objects.length; i += batchSize) {
            const batch = k2Objects.slice(i, i + batchSize);
            const { error } = await supabase
              .from('k2_objects')
              .upsert(batch, { onConflict: 'epic_id' });
            
            if (error) {
              console.error(`K2 batch ${i} error:`, error);
              errors.push(`K2 batch ${i}: ${error.message}`);
            } else {
              k2Count += batch.length;
            }
          }
          console.log(`Inserted ${k2Count} K2 objects`);
        }
      } catch (error) {
        console.error('K2 error:', error);
        errors.push(`K2: ${error.message}`);
      }
    }

    const totalCount = keplerCount + tessCount + k2Count;

    if (totalCount === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Failed to import any data',
          errors,
          kepler_count: 0,
          tess_count: 0,
          k2_count: 0
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully imported ${totalCount} exoplanets from NASA`,
        kepler_count: keplerCount,
        tess_count: tessCount,
        k2_count: k2Count,
        errors: errors.length > 0 ? errors : undefined,
        source: 'NASA Exoplanet Archive',
        timestamp: new Date().toISOString()
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Fatal error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        message: 'Failed to fetch data from NASA'
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});