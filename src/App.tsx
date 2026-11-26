import { useCallback, useEffect, useState } from 'react';
import { AppHubDashboard } from './components/AppHubDashboard';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { Footer } from './components/Footer';
import { HeroSearch } from './components/HeroSearch';
import { ServiceModal } from './components/ServiceModal';
import { SsoModal } from './components/SsoModal';
import { TopBar } from './components/TopBar';
import type { VzService } from './data/services';
import { useHubLauncherState } from './hooks/useHubLauncherState';
import { useHubMode, type HubMode } from './hooks/useHubMode';
import { useLanguage } from './hooks/useLanguage';
import { usePathRouter } from './hooks/usePathRouter';
import { useSsoSession } from './hooks/useSsoSession';
import { useTheme } from './hooks/useTheme';

export default function App() {
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const { session, age, isVerifiedAdult21, signIn, signOut } = useSsoSession();
  const { route, navigate } = usePathRouter();
  const { hubMode, setHubMode, activeDomain } = useHubMode();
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

  // Sync /play and /apps path navigation to hubMode
  useEffect(() => {
    if (route.pathname === '/play') {
      setHubMode('play');
    } else if (route.pathname === '/apps') {
      setHubMode('app');
    }
  }, [route.pathname, setHubMode]);

  const handleSelectHubMode = useCallback(
    (nextMode: HubMode) => {
      setHubMode(nextMode);
      navigate(nextMode === 'play' ? '/play' : '/apps');
    },
    [setHubMode, navigate]
  );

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
      canonical.href = `https://${activeDomain}${route.pathname === '/' ? '/' : route.pathname}`;
    }
  }, [route.pathname, lang, hubMode, activeDomain]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-slate-900 dark:bg-[#0B0D11] dark:text-slate-100">
      <TopBar
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onChangeTheme={setTheme}
        hubMode={hubMode}
        onSelectHubMode={handleSelectHubMode}
        activeDomain={activeDomain}
        route={route}
        isAuthenticated={session.isAuthenticated}
        username={session.username}
        onNavigate={navigate}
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
          onSelectHubMode={handleSelectHubMode}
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
        onSelectHubMode={handleSelectHubMode}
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
        session={session}
        age={age}
        isVerifiedAdult21={isVerifiedAdult21}
        onSignIn={signIn}
        onSignOut={signOut}
        onClose={() => setSsoOpen(false)}
      />
    </div>
  );
}
