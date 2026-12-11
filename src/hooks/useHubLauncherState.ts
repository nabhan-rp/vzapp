import { useCallback, useEffect, useState } from 'react';
import { HUB_CATALOG } from '../data/hubCatalog';
import type { HubMode } from './useHubMode';

export interface RecentLaunchEntry {
  id: string;
  launchedAt: number;
}

interface HubLauncherSyncOptions {
  accessToken?: string | null;
  isAuthenticated?: boolean;
  hubMode?: HubMode;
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

export function useHubLauncherState(options?: HubLauncherSyncOptions) {
  const accessToken = options?.accessToken ?? null;
  const isAuthenticated = Boolean(options?.isAuthenticated && accessToken);
  const hubMode = options?.hubMode ?? 'app';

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

  // Merge cloud-persisted & legacy Auth0 favorites via dual-identity lookup on sign-in
  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;
    let cancelled = false;

    const loadCollection = async () => {
      try {
        const resp = await fetch('/api/me/collection', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
        });
        if (!resp.ok || cancelled) return;
        const data = (await resp.json()) as {
          ok?: boolean;
          savedItemIds?: unknown;
        };
        if (!data.ok || !Array.isArray(data.savedItemIds)) return;

        const remoteIds = data.savedItemIds.filter(
          (id): id is string => typeof id === 'string' && VALID_CATALOG_IDS.has(id)
        );
        if (remoteIds.length > 0 && !cancelled) {
          setPinnedIds((prev) => Array.from(new Set([...remoteIds, ...prev])));
        }
      } catch {
        // Keep local collection if backend is unavailable
      }
    };

    void loadCollection();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, accessToken]);

  const togglePin = useCallback(
    (id: string) => {
      if (!VALID_CATALOG_IDS.has(id)) return;

      setPinnedIds((prev) => {
        const willBePinned = !prev.includes(id);
        const next = willBePinned ? [id, ...prev] : prev.filter((item) => item !== id);

        if (isAuthenticated && accessToken) {
          void fetch('/api/me/collection', {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              itemId: id,
              pinned: willBePinned,
              hubScope: hubMode,
            }),
          }).catch(() => {
            // Non-blocking sync
          });
        }

        return next;
      });
    },
    [isAuthenticated, accessToken, hubMode]
  );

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
