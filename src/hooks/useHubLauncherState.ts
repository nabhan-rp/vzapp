import { useCallback, useEffect, useState } from 'react';
import { HUB_CATALOG } from '../data/hubCatalog';

export interface RecentLaunchEntry {
  id: string;
  launchedAt: number;
}

const PINNED_STORAGE_KEY = 'vz_hub_pinned_ids';
const RECENT_STORAGE_KEY = 'vz_hub_recent_launches';
const MAX_RECENT = 6;
const VALID_CATALOG_IDS = new Set(HUB_CATALOG.map((item) => item.id));

function readPinnedIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (id): id is string => typeof id === 'string' && VALID_CATALOG_IDS.has(id)
        );
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function readRecentLaunches(): RecentLaunchEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (entry): entry is RecentLaunchEntry =>
            typeof entry === 'object' &&
            entry !== null &&
            typeof entry.id === 'string' &&
            VALID_CATALOG_IDS.has(entry.id) &&
            typeof entry.launchedAt === 'number'
        );
      }
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function useHubLauncherState() {
  const [pinnedIds, setPinnedIds] = useState<string[]>(readPinnedIds);
  const [recentLaunches, setRecentLaunches] = useState<RecentLaunchEntry[]>(readRecentLaunches);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
    } catch {
      // Ignore storage errors
    }
  }, [pinnedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentLaunches));
    } catch {
      // Ignore storage errors
    }
  }, [recentLaunches]);

  const togglePin = useCallback((id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const isPinned = useCallback(
    (id: string) => pinnedIds.includes(id),
    [pinnedIds]
  );

  const recordLaunch = useCallback((id: string) => {
    const now = Date.now();
    setRecentLaunches((prev) => {
      const withoutCurrent = prev.filter((item) => item.id !== id);
      return [{ id, launchedAt: now }, ...withoutCurrent].slice(0, MAX_RECENT);
    });
  }, []);

  const clearRecentLaunches = useCallback(() => {
    setRecentLaunches([]);
  }, []);

  return {
    pinnedIds,
    recentLaunches,
    isPinned,
    togglePin,
    recordLaunch,
    clearRecentLaunches,
  };
}
