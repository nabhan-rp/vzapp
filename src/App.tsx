import { useCallback, useEffect, useMemo, useState } from 'react';
import { Auth0Provider, useAuth0, type AppState } from '@auth0/auth0-react';
import { AppHubDashboard } from './components/AppHubDashboard';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { Footer } from './components/Footer';
import { HeroSearch } from './components/HeroSearch';
import { ServiceModal } from './components/ServiceModal';
import { SsoModal } from './components/SsoModal';
import { TopBar } from './components/TopBar';
import { getAuth0Config, isSafeReturnPath, type Auth0PortalConfig } from './config/auth0';
import type { VzService } from './data/services';
import { useHubLauncherState } from './hooks/useHubLauncherState';
import { useHubMode, type HubMode } from './hooks/useHubMode';
import { useLanguage } from './hooks/useLanguage';
import { useTheme } from './hooks/useTheme';

interface AppShellProps {
  hubMode: HubMode;
  isProductionHost: boolean;
  activeDomain: string;
  auth0Config: Auth0PortalConfig;
  onSelectHubMode: (mode: HubMode) => void;
}

function AppShell({
  hubMode,
  isProductionHost,
  activeDomain,
  auth0Config,
  onSelectHubMode,
}: AppShellProps) {
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const { isLoading: isAuthLoading, isAuthenticated, user, error: authError } = useAuth0();
  const {
    pinnedIds,
    recentLaunches,
    isPinned,
    togglePin,
    recordLaunch,
    clearRecentLaunches,
  } = useHubLauncherState();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState<VzService | null>(null);
  const [ssoOpen, setSsoOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Open Account modal automatically if Auth0 returns a callback error so the user sees clear feedback
  useEffect(() => {
    if (authError) {
      setSsoOpen(true);
    }
  }, [authError]);

  // Global Cmd/Ctrl+K listener for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Sync document title and canonical link per active domain & language
  useEffect(() => {
    const pageTitle =
      hubMode === 'play'
        ? lang === 'id'
          ? 'VZ Play — Aplikasi & Game Interaktif (*.game.vz.gay & games.vz.gay)'
          : 'VZ Play — Interactive Apps & Games (*.game.vz.gay & games.vz.gay)'
        : lang === 'id'
          ? 'VZ App Hub — Aplikasi *.app.vz.gay & Domain Kustom'
          : 'VZ App Hub — *.app.vz.gay & Custom Domain Applications';

    document.title = pageTitle;

    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) {
      canonical.href = `https://${activeDomain}/`;
    }
  }, [lang, hubMode, activeDomain]);

  const userDisplayName = user?.name || user?.nickname || user?.email || 'VZ Member';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-slate-900 dark:bg-[#0B0D11] dark:text-slate-100">
      <TopBar
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onChangeTheme={setTheme}
        hubMode={hubMode}
        isProductionHost={isProductionHost}
        onSelectHubMode={onSelectHubMode}
        activeDomain={activeDomain}
        isAuthLoading={isAuthLoading}
        isAuthenticated={isAuthenticated}
        userDisplayName={userDisplayName}
        onRecordLaunch={recordLaunch}
        onOpenSso={() => setSsoOpen(true)}
      />

      <main className="flex-1">
        <HeroSearch
          lang={lang}
          onChangeLang={setLang}
          theme={theme}
          onChangeTheme={setTheme}
          hubMode={hubMode}
          isProductionHost={isProductionHost}
          onSelectHubMode={onSelectHubMode}
          activeDomain={activeDomain}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          onRecordShortcutLaunch={recordLaunch}
        />

        <AppHubDashboard
          lang={lang}
          hubMode={hubMode}
          searchQuery={searchQuery}
          pinnedIds={pinnedIds}
          recentLaunches={recentLaunches}
          isPinned={isPinned}
          onTogglePin={togglePin}
          onRecordLaunch={recordLaunch}
          onClearRecent={clearRecentLaunches}
          onSelectService={setSelectedService}
        />
      </main>

      <Footer
        lang={lang}
        activeDomain={activeDomain}
        onOpenSso={() => setSsoOpen(true)}
      />

      <CommandPaletteModal
        isOpen={paletteOpen}
        lang={lang}
        hubMode={hubMode}
        isPinned={isPinned}
        onTogglePin={togglePin}
        onRecordLaunch={recordLaunch}
        onSelectHubMode={onSelectHubMode}
        onSelectService={setSelectedService}
        onOpenSso={() => setSsoOpen(true)}
        onClose={() => setPaletteOpen(false)}
      />

      <ServiceModal
        service={selectedService}
        lang={lang}
        onClose={() => setSelectedService(null)}
      />

      <SsoModal
        isOpen={ssoOpen}
        lang={lang}
        activeDomain={activeDomain}
        auth0Domain={auth0Config.domain}
        accountPortalUrl={auth0Config.accountPortalUrl}
        onClose={() => setSsoOpen(false)}
      />
    </div>
  );
}

export default function App() {
  const { hubMode, switchHub, isProductionHost, activeDomain } = useHubMode();

  const auth0Config = useMemo(() => getAuth0Config(hubMode), [hubMode]);

  const handleRedirectCallback = useCallback((appState?: AppState) => {
    if (typeof window === 'undefined') return;
    const targetPath = isSafeReturnPath(appState?.returnTo) ? appState.returnTo : '/';
    window.history.replaceState({}, document.title, targetPath);
  }, []);

  return (
    <Auth0Provider
      key={`${hubMode}:${auth0Config.clientId}`}
      domain={auth0Config.domain}
      clientId={auth0Config.clientId}
      authorizationParams={{
        redirect_uri: auth0Config.redirectUri,
      }}
      cacheLocation="memory"
      onRedirectCallback={handleRedirectCallback}
    >
      <AppShell
        hubMode={hubMode}
        isProductionHost={isProductionHost}
        activeDomain={activeDomain}
        auth0Config={auth0Config}
        onSelectHubMode={switchHub}
      />
    </Auth0Provider>
  );
}
