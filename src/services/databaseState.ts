import { supabase } from '../lib/supabase';

export interface DatabaseLoadState {
  isLoaded: boolean;
  loadedAt: string | null;
  keplerCount: number;
  tessCount: number;
  k2Count: number;
  totalCount: number;
}

const STORAGE_KEY = 'exoai_database_state';
const CACHE_DURATION_HOURS = 24;

export function getDatabaseState(): DatabaseLoadState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const state: DatabaseLoadState = JSON.parse(stored);

      if (state.loadedAt) {
        const loadedDate = new Date(state.loadedAt);
        const now = new Date();
        const hoursSinceLoad = (now.getTime() - loadedDate.getTime()) / (1000 * 60 * 60);

        if (hoursSinceLoad < CACHE_DURATION_HOURS) {
          return state;
        }
      }
    }
  } catch (error) {
    console.error('Error reading database state:', error);
  }

  return {
    isLoaded: false,
    loadedAt: null,
    keplerCount: 0,
    tessCount: 0,
    k2Count: 0,
    totalCount: 0
  };
}

export function saveDatabaseState(state: Omit<DatabaseLoadState, 'loadedAt' | 'isLoaded'>): void {
  try {
    const fullState: DatabaseLoadState = {
      ...state,
      isLoaded: true,
      loadedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fullState));
  } catch (error) {
    console.error('Error saving database state:', error);
  }
}

export function clearDatabaseState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Error clearing database state:', error);
  }
}

export async function verifyDatabaseLoaded(): Promise<DatabaseLoadState> {
  try {
    const [keplerResult, tessResult, k2Result] = await Promise.all([
      supabase.from('kepler_objects').select('id', { count: 'exact', head: true }),
      supabase.from('tess_objects').select('id', { count: 'exact', head: true }),
      supabase.from('k2_objects').select('id', { count: 'exact', head: true })
    ]);

    const keplerCount = keplerResult.count || 0;
    const tessCount = tessResult.count || 0;
    const k2Count = k2Result.count || 0;
    const totalCount = keplerCount + tessCount + k2Count;

    const state: DatabaseLoadState = {
      isLoaded: totalCount > 0,
      loadedAt: totalCount > 0 ? new Date().toISOString() : null,
      keplerCount,
      tessCount,
      k2Count,
      totalCount
    };

    if (state.isLoaded) {
      saveDatabaseState(state);
    }

    return state;
  } catch (error) {
    console.error('Error verifying database:', error);
    return getDatabaseState();
  }
}

export function getLoadedDatabaseSummary(state: DatabaseLoadState): string {
  if (!state.isLoaded) {
    return 'No data loaded yet. Click "Load NASA Data" to import exoplanet data from Kepler, TESS, and K2 missions.';
  }

  const loadedDate = state.loadedAt ? new Date(state.loadedAt) : null;
  const dateStr = loadedDate ? loadedDate.toLocaleDateString() : 'unknown';

  let summary = `**Database loaded!** (${dateStr})\n\n`;
  summary += `**Available data:**\n`;

  if (state.keplerCount > 0) {
    summary += `- ${state.keplerCount.toLocaleString()} Kepler objects\n`;
  }
  if (state.tessCount > 0) {
    summary += `- ${state.tessCount.toLocaleString()} TESS objects\n`;
  }
  if (state.k2Count > 0) {
    summary += `- ${state.k2Count.toLocaleString()} K2 objects\n`;
  }

  summary += `\n**Total:** ${state.totalCount.toLocaleString()} exoplanets ready to explore!`;

  return summary;
}
