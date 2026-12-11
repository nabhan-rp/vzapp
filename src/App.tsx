import { useEffect, useMemo, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { AppHubDashboard } from './components/AppHubDashboard';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { Footer } from './components/Footer';
import { HeroSearch } from './components/HeroSearch';
import { ServiceModal } from './components/ServiceModal';
import { TopBar } from './components/TopBar';
import { getVzAccountConfig, type VzAccountConfig } from './config/vzAccount';
import { VzAuthProvider, useVzAuth } from './contexts/VzAuthContext';
import type { VzService } from './data/services';
import { useHubLauncherState } from './hooks/useHubLauncherState';
import { useHubMode, type HubMode } from './hooks/useHubMode';
import { useLanguage } from './hooks/useLanguage';
import { useTheme } from './hooks/useTheme';
import { applySeoToDocument } from './utils/seo';

interface AppShellProps {
  hubMode: HubMode;
  isProductionHost: boolean;
  activeDomain: string;
  accountConfig: VzAccountConfig;
  onSelectHubMode: (mode: HubMode) => void;
}

function AppShell({
  hubMode,
  isProductionHost,
  activeDomain,
  accountConfig,
  onSelectHubMode,
}: AppShellProps) {
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const {
    isLoading: isAuthLoading,
    isAuthenticated,
    user,
    accessToken,
    error: authError,
  } = useVzAuth();
  const {
    pinnedIds,
    recentLaunches,
    isPinned,
    togglePin,
    recordLaunch,
    clearRecentLaunches,
  } = useHubLauncherState({
    accessToken,
    isAuthenticated,
    hubMode,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedService, setSelectedService] = useState<VzService | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Open Account modal automatically if sign-in returns an error so the user sees clear feedback
  useEffect(() => {
    if (authError) {
      setAccountOpen(true);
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

  // Sync full SEO metadata, OpenGraph/Twitter cards, and Schema.org ItemList JSON-LD
  useEffect(() => {
    applySeoToDocument(hubMode, lang);
  }, [lang, hubMode]);

  const userDisplayName =
    user?.name || user?.username || user?.vzMail || user?.primaryEmail || 'VZ Member';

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
        accountPortalUrl={accountConfig.accountPortalUrl}
        isAuthLoading={isAuthLoading}
        isAuthenticated={isAuthenticated}
        userDisplayName={userDisplayName}
        onRecordLaunch={recordLaunch}
        onOpenAccount={() => setAccountOpen(true)}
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
        onOpenAccount={() => setAccountOpen(true)}
      />

      <CommandPaletteModal
        isOpen={paletteOpen}
        lang={lang}
        hubMode={hubMode}
        accountPortalUrl={accountConfig.accountPortalUrl}
        isPinned={isPinned}
        onTogglePin={togglePin}
        onRecordLaunch={recordLaunch}
        onSelectHubMode={onSelectHubMode}
        onSelectService={setSelectedService}
        onOpenAccount={() => setAccountOpen(true)}
        onClose={() => setPaletteOpen(false)}
      />

      <ServiceModal
        service={selectedService}
        lang={lang}
        onClose={() => setSelectedService(null)}
      />

      <AccountModal
        isOpen={accountOpen}
        lang={lang}
        activeDomain={activeDomain}
        accountsDomain={accountConfig.accountsDomain}
        accountPortalUrl={accountConfig.accountPortalUrl}
        onClose={() => setAccountOpen(false)}
      />
    </div>
  );
}

export default function App() {
  const { hubMode, switchHub, isProductionHost, activeDomain } = useHubMode();

  const accountConfig = useMemo(() => getVzAccountConfig(hubMode), [hubMode]);

  return (
    <VzAuthProvider config={accountConfig}>
      <AppShell
        hubMode={hubMode}
        isProductionHost={isProductionHost}
        activeDomain={activeDomain}
        accountConfig={accountConfig}
        onSelectHubMode={switchHub}
      />
    </VzAuthProvider>
  );
}
