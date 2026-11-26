import { useCallback, useEffect, useState } from 'react';

export type HubMode = 'app' | 'play';

const HUB_MODE_STORAGE_KEY = 'vz_hub_mode';

function detectHostnameInfo(): {
  hostMode: HubMode | null;
  isProductionHost: boolean;
} {
  if (typeof window === 'undefined') {
    return { hostMode: null, isProductionHost: false };
  }

  const host = window.location.hostname.toLowerCase();
  if (host === 'play.vz.gay' || host.startsWith('play.')) {
    return { hostMode: 'play', isProductionHost: true };
  }
  if (host === 'app.vz.gay' || host.startsWith('app.')) {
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

  const path = window.location.pathname.toLowerCase();
  if (path === '/play' || path.startsWith('/play/')) {
    return 'play';
  }
  if (path === '/apps' || path.startsWith('/apps/')) {
    return 'app';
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

export function useHubMode() {
  const [{ isProductionHost }] = useState(detectHostnameInfo);
  const [hubMode, setHubModeState] = useState<HubMode>(resolveInitialHubMode);

  const setHubMode = useCallback((nextMode: HubMode) => {
    setHubModeState(nextMode);
    try {
      localStorage.setItem(HUB_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(HUB_MODE_STORAGE_KEY, hubMode);
    } catch {
      // Ignore storage errors
    }
  }, [hubMode]);

  const activeDomain = hubMode === 'play' ? 'play.vz.gay' : 'app.vz.gay';
  const siblingDomain = hubMode === 'play' ? 'app.vz.gay' : 'play.vz.gay';

  return {
    hubMode,
    setHubMode,
    isProductionHost,
    activeDomain,
    siblingDomain,
  };
}
