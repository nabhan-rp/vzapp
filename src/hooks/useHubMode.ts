import { useCallback, useEffect, useState } from 'react';

export type HubMode = 'app' | 'play';

export const APP_HUB_URL = 'https://app.vz.gay/';
export const PLAY_HUB_URL = 'https://play.vz.gay/';

const HUB_MODE_STORAGE_KEY = 'vz_hub_mode';

function detectHostnameInfo(): {
  hostMode: HubMode | null;
  isProductionHost: boolean;
} {
  if (typeof window === 'undefined') {
    return { hostMode: null, isProductionHost: false };
  }

  const host = window.location.hostname.toLowerCase();
  if (host === 'play.vz.gay' || host.endsWith('.play.vz.gay')) {
    return { hostMode: 'play', isProductionHost: true };
  }
  if (host === 'app.vz.gay' || host.endsWith('.app.vz.gay')) {
    return { hostMode: 'app', isProductionHost: true };
  }

  return { hostMode: null, isProductionHost: false };
}

function resolveInitialHubMode(): HubMode {
  if (typeof window === 'undefined') return 'app';

  const { hostMode, isProductionHost } = detectHostnameInfo();
  if (isProductionHost && hostMode) {
    return hostMode;
  }

  const params = new URLSearchParams(window.location.search);
  const queryHub = params.get('hub');
  if (queryHub === 'play' || queryHub === 'app') {
    return queryHub;
  }

  try {
    const saved = localStorage.getItem(HUB_MODE_STORAGE_KEY);
    if (saved === 'play' || saved === 'app') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }

  return hostMode ?? 'app';
}

export function getHubUrl(mode: HubMode): string {
  return mode === 'play' ? PLAY_HUB_URL : APP_HUB_URL;
}

export function useHubMode() {
  const [{ isProductionHost }] = useState(detectHostnameInfo);
  const [hubMode, setHubModeState] = useState<HubMode>(resolveInitialHubMode);

  const switchHub = useCallback(
    (nextMode: HubMode) => {
      if (isProductionHost) {
        if (nextMode === hubMode) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        window.location.assign(getHubUrl(nextMode));
        return;
      }

      setHubModeState(nextMode);
      try {
        localStorage.setItem(HUB_MODE_STORAGE_KEY, nextMode);
      } catch {
        // Ignore storage errors
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isProductionHost, hubMode]
  );

  useEffect(() => {
    if (!isProductionHost) {
      try {
        localStorage.setItem(HUB_MODE_STORAGE_KEY, hubMode);
      } catch {
        // Ignore storage errors
      }
    }
  }, [hubMode, isProductionHost]);

  const activeDomain = hubMode === 'play' ? 'play.vz.gay' : 'app.vz.gay';
  const siblingDomain = hubMode === 'play' ? 'app.vz.gay' : 'play.vz.gay';

  return {
    hubMode,
    switchHub,
    isProductionHost,
    activeDomain,
    siblingDomain,
  };
}
