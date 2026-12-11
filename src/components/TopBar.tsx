import { useEffect, useState, type MouseEvent } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  Gamepad2,
  Globe,
  LayoutGrid,
  Menu,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import { GAMES_DASHBOARD_URL, MAIN_PORTAL_URL } from '../data/hubCatalog';
import { UI_COPY, type Language } from '../data/i18n';
import { APP_HUB_URL, PLAY_HUB_URL, type HubMode } from '../hooks/useHubMode';
import type { ThemePreference } from '../hooks/useTheme';

interface TopBarProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: ThemePreference;
  onChangeTheme: (theme: ThemePreference) => void;
  hubMode: HubMode;
  isProductionHost: boolean;
  onSelectHubMode: (mode: HubMode) => void;
  activeDomain: string;
  accountPortalUrl: string;
  isAuthLoading: boolean;
  isAuthenticated: boolean;
  userDisplayName: string;
  onRecordLaunch: (id: string) => void;
  onOpenAccount: () => void;
}

export function TopBar({
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  hubMode,
  isProductionHost,
  onSelectHubMode,
  activeDomain,
  accountPortalUrl,
  isAuthLoading,
  isAuthenticated,
  userDisplayName,
  onRecordLaunch,
  onOpenAccount,
}: TopBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const t = UI_COPY[lang];
  const navCopy = t.nav;

  useEffect(() => {
    setDrawerOpen(false);
  }, [hubMode]);

  useEffect(() => {
    if (!drawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const handlePortalLinkClick = (e: MouseEvent<HTMLAnchorElement>, targetMode: HubMode) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    // On production (*.vz.gay), let the browser navigate directly to the sibling domain (app.vz.gay <-> play.vz.gay)
    if (isProductionHost && targetMode !== hubMode) {
      setDrawerOpen(false);
      return;
    }

    e.preventDefault();
    setDrawerOpen(false);
    onSelectHubMode(targetMode);
  };

  const handleBrandClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const authButtonLabel = isAuthLoading
    ? navCopy.loadingAuth
    : isAuthenticated
      ? userDisplayName
      : navCopy.signIn;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-[#232732] bg-[#FAFAFA]/95 dark:bg-[#0B0D11]/95 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href={hubMode === 'play' ? PLAY_HUB_URL : APP_HUB_URL}
            onClick={handleBrandClick}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm"
          >
            {activeDomain}
          </a>

          {/* Zone 2: 4 concise single-line text navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href={APP_HUB_URL}
              onClick={(e) => handlePortalLinkClick(e, 'app')}
              aria-current={hubMode === 'app' ? 'page' : undefined}
              className={`transition-colors duration-150 whitespace-nowrap shrink-0 underline-offset-8 ${
                hubMode === 'app'
                  ? 'text-blue-600 dark:text-blue-400 underline font-semibold'
                  : 'hover:text-slate-900 dark:hover:text-white hover:underline'
              }`}
            >
              {navCopy.appHub}
            </a>

            <a
              href={PLAY_HUB_URL}
              onClick={(e) => handlePortalLinkClick(e, 'play')}
              aria-current={hubMode === 'play' ? 'page' : undefined}
              className={`transition-colors duration-150 whitespace-nowrap shrink-0 underline-offset-8 ${
                hubMode === 'play'
                  ? 'text-blue-600 dark:text-blue-400 underline font-semibold'
                  : 'hover:text-slate-900 dark:hover:text-white hover:underline'
              }`}
            >
              {navCopy.playHub}
            </a>

            <a
              href={GAMES_DASHBOARD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRecordLaunch('games-dashboard')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {navCopy.gamesPortal}
            </a>

            <a
              href={MAIN_PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-8 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {navCopy.mainPortal}
            </a>
          </nav>

          {/* Zone 3: User Profile / Account CTA + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <div className="flex items-center gap-1.5">
                <a
                  href={accountPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={navCopy.profileTooltip}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 max-w-[165px] sm:max-w-[210px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D11]"
                >
                  <UserRound className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{userDisplayName}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-85" />
                </a>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  aria-label={navCopy.accountMenuLabel}
                  title={navCopy.accountMenuLabel}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-[#252A36] bg-white dark:bg-[#141821] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1D222F] transition-colors cursor-pointer shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAccount}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 max-w-[160px] sm:max-w-[200px] truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D11] cursor-pointer"
              >
                {authButtonLabel}
              </button>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                drawerOpen
                  ? lang === 'id'
                    ? 'Tutup menu navigasi'
                    : 'Close navigation menu'
                  : lang === 'id'
                    ? 'Buka menu navigasi'
                    : 'Open navigation menu'
              }
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-[#252A36] bg-white dark:bg-[#141821] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1D222F] transition-colors cursor-pointer shrink-0"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Hamburger Navigation Drawer */}
      {drawerOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'id' ? 'Menu Navigasi Mobile' : 'Mobile Navigation Menu'}
          className="fixed inset-0 z-50 md:hidden flex justify-end bg-black/55 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-[340px] h-full overflow-y-auto bg-white dark:bg-[#101319] border-l border-slate-200 dark:border-[#232732] shadow-2xl flex flex-col justify-between p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#232732]">
                <div>
                  <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                    {activeDomain}
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.hub.hubSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={lang === 'id' ? 'Tutup menu' : 'Close menu'}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-[#252A36] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Portal Switcher */}
              <div>
                <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                  {lang === 'id' ? 'Pilih Portal' : 'Switch Portal'}
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#171B24] border border-slate-200/80 dark:border-[#242A38]">
                  <a
                    href={APP_HUB_URL}
                    onClick={(e) => handlePortalLinkClick(e, 'app')}
                    aria-current={hubMode === 'app' ? 'page' : undefined}
                    className={`py-2 text-center font-mono text-xs font-semibold rounded-lg transition-colors ${
                      hubMode === 'app'
                        ? 'bg-white dark:bg-[#242A37] text-blue-600 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    app.vz.gay
                  </a>
                  <a
                    href={PLAY_HUB_URL}
                    onClick={(e) => handlePortalLinkClick(e, 'play')}
                    aria-current={hubMode === 'play' ? 'page' : undefined}
                    className={`py-2 text-center font-mono text-xs font-semibold rounded-lg transition-colors ${
                      hubMode === 'play'
                        ? 'bg-white dark:bg-[#242A37] text-blue-600 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    play.vz.gay
                  </a>
                </div>
              </div>

              {/* Focused Navigation */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Navigasi Hub' : 'Hub Navigation'}</span>
                </div>

                <nav className="space-y-1">
                  <a
                    href={APP_HUB_URL}
                    onClick={(e) => handlePortalLinkClick(e, 'app')}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      hubMode === 'app'
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#181C26]'
                    }`}
                  >
                    <span>{navCopy.appHub} (app.vz.gay)</span>
                    <ChevronRight className="w-4 h-4 opacity-60" />
                  </a>

                  <a
                    href={PLAY_HUB_URL}
                    onClick={(e) => handlePortalLinkClick(e, 'play')}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      hubMode === 'play'
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#181C26]'
                    }`}
                  >
                    <span>{navCopy.playHub} (play.vz.gay)</span>
                    <ChevronRight className="w-4 h-4 opacity-60" />
                  </a>

                  <a
                    href={GAMES_DASHBOARD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      onRecordLaunch('games-dashboard');
                      setDrawerOpen(false);
                    }}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#181C26] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>games.vz.gay</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 opacity-60" />
                  </a>

                  <a
                    href={MAIN_PORTAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#181C26] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      <span>{navCopy.mainPortal}</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 opacity-60" />
                  </a>
                </nav>
              </div>

              {/* Language & Theme Controls inside Mobile Drawer */}
              <div className="pt-4 border-t border-slate-200 dark:border-[#232732] space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                    <Globe className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Bahasa' : 'Language'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#171B24] border border-slate-200/80 dark:border-[#242A38]">
                    <button
                      type="button"
                      onClick={() => onChangeLang('id')}
                      aria-pressed={lang === 'id'}
                      className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        lang === 'id'
                          ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Indonesia (ID)
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeLang('en')}
                      aria-pressed={lang === 'en'}
                      className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        lang === 'en'
                          ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      English (EN)
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                    {lang === 'id' ? 'Tema Tampilan' : 'Display Theme'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#171B24] border border-slate-200/80 dark:border-[#242A38]">
                    <button
                      type="button"
                      onClick={() => onChangeTheme('system')}
                      aria-pressed={theme === 'system'}
                      className={`inline-flex items-center justify-center gap-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        theme === 'system'
                          ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>{t.controls.themeSystem}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTheme('light')}
                      aria-pressed={theme === 'light'}
                      className={`inline-flex items-center justify-center gap-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        theme === 'light'
                          ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>{t.controls.themeLight}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeTheme('dark')}
                      aria-pressed={theme === 'dark'}
                      className={`inline-flex items-center justify-center gap-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                        theme === 'dark'
                          ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>{t.controls.themeDark}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Account & Profile Actions in Mobile Drawer */}
            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-[#232732] space-y-2">
              {isAuthenticated && (
                <a
                  href={accountPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-xl transition-colors"
                >
                  <UserRound className="w-4 h-4 shrink-0" />
                  <span className="truncate">{userDisplayName}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenAccount();
                }}
                className={`w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
                  isAuthenticated
                    ? 'text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-[#1E232F] dark:hover:bg-[#272D3C]'
                    : 'text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {isAuthenticated ? navCopy.accountMenuLabel : authButtonLabel}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
