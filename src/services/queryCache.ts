import { supabase } from '../lib/supabase';
import type { ExoplanetData } from '../types';

interface CachedQuery {
  query_hash: string;
  query_text: string;
  result_data: ExoplanetData[];
  result_count: number;
}

function generateQueryHash(query: string, filters?: any): string {
  const content = JSON.stringify({ query: query.toLowerCase().trim(), filters });
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export async function getCachedQuery(
  query: string,
  filters?: any
): Promise<ExoplanetData[] | null> {
  try {
    const queryHash = generateQueryHash(query, filters);

    const { data, error } = await supabase
      .from('query_cache')
      .select('result_data, id, access_count')
      .eq('query_hash', queryHash)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    await supabase
      .from('query_cache')
      .update({
        accessed_at: new Date().toISOString(),
        access_count: (data.access_count || 0) + 1
      })
      .eq('id', data.id);

    return data.result_data as ExoplanetData[];
  } catch (error) {
    console.error('Cache read error:', error);
    return null;
  }
}

export async function setCachedQuery(
  query: string,
  filters: any,
  results: ExoplanetData[]
): Promise<void> {
  try {
    const queryHash = generateQueryHash(query, filters);

    const cacheData: CachedQuery = {
      query_hash: queryHash,
      query_text: query,
      result_data: results,
      result_count: results.length
    };

    const { error } = await supabase
      .from('query_cache')
      .upsert(cacheData, {
        onConflict: 'query_hash',
        ignoreDuplicates: false
      });

    if (error) {
      console.error('Cache write error:', error);
    }
  } catch (error) {
    console.error('Cache write error:', error);
  }
}

export async function getAggregationCache(
  cacheKey: string
): Promise<any | null> {
  try {
    const { data, error } = await supabase
      .from('aggregation_cache')
      .select('data, is_valid')
      .eq('cache_key', cacheKey)
      .eq('is_valid', true)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data.data;
  } catch (error) {
    console.error('Aggregation cache read error:', error);
    return null;
  }
}

export async function setAggregationCache(
  cacheKey: string,
  cacheType: string,
  data: any
): Promise<void> {
  try {
    const { error } = await supabase
      .from('aggregation_cache')
      .upsert({
        cache_key: cacheKey,
        cache_type: cacheType,
        data: data,
        updated_at: new Date().toISOString(),
        is_valid: true
      }, {
        onConflict: 'cache_key',
        ignoreDuplicates: false
      });

    if (error) {
      console.error('Aggregation cache write error:', error);
    }
  } catch (error) {
    console.error('Aggregation cache write error:', error);
  }
}

export async function invalidateAggregationCache(
  cacheType?: string
): Promise<void> {
  try {
    let query = supabase
      .from('aggregation_cache')
      .update({ is_valid: false });

    if (cacheType) {
      query = query.eq('cache_type', cacheType);
    }

    await query;
  } catch (error) {
    console.error('Cache invalidation error:', error);
  }
}

export async function cleanOldCache(): Promise<void> {
  try {
    await supabase.rpc('clean_query_cache');
  } catch (error) {
    console.error('Cache cleanup error:', error);
  }
}
