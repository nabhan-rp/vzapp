import { useEffect, useRef, type MouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Command,
  Gamepad2,
  LayoutGrid,
  Monitor,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { UI_COPY, type Language } from '../data/i18n';
import type { HubMode } from '../hooks/useHubMode';
import type { ParsedRoute } from '../hooks/usePathRouter';
import type { ThemePreference } from '../hooks/useTheme';

interface HeroSearchProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme: ThemePreference;
  onChangeTheme: (theme: ThemePreference) => void;
  hubMode: HubMode;
  onChangeHubMode: (mode: HubMode) => void;
  activeDomain: string;
  route: ParsedRoute;
  onNavigate: (to: string) => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  onOpenCommandPalette: () => void;
  onRecordShortcutLaunch: (id: string) => void;
}

const APP_SHORTCUTS = [
  { id: 'myvault', label: 'myvault.app.vz.gay', href: 'https://myvault.app.vz.gay' },
  { id: 'pdftoblade', label: 'pdftoblade.app.vz.gay', href: 'https://pdftoblade.app.vz.gay' },
  { id: 'directqr', label: 'directqr.app.vz.gay', href: 'https://directqr.app.vz.gay' },
  { id: 'mail', label: 'mail.vz.gay', href: 'https://mail.vz.gay' },
  { id: 'links', label: 'links.vz.gay', href: 'https://links.vz.gay' },
  { id: 'search', label: 'search.vz.gay', href: 'https://search.vz.gay' },
  { id: 'files', label: 'files.vz.gay', href: 'https://files.vz.gay' },
  { id: 'omnipostai', label: 'omnipostai.code.vz.gay', href: 'https://omnipostai.code.vz.gay' },
  { id: 'lovelogicai', label: 'lovelogicai.kopi.pw', href: 'https://lovelogicai.kopi.pw' },
  { id: 'wiyataxlms', label: 'wiyataxlms.code.vz.gay', href: 'https://wiyataxlms.code.vz.gay' },
];

const PLAY_SHORTCUTS = [
  { id: 'game', label: 'game.vz.gay (Under Dev)', href: 'https://game.vz.gay' },
  { id: 'inkframeflipbook', label: 'inkframeflipbook.game.vz.gay', href: 'https://inkframeflipbook.game.vz.gay' },
  { id: 'republikjomokerto', label: 'republikjomokerto.vercel.app', href: 'https://republikjomokerto.vercel.app' },
  { id: 'lovelogicai', label: 'lovelogicai.kopi.pw', href: 'https://lovelogicai.kopi.pw' },
  { id: 'myvault', label: 'myvault.app.vz.gay', href: 'https://myvault.app.vz.gay' },
  { id: 'directqr', label: 'directqr.app.vz.gay', href: 'https://directqr.app.vz.gay' },
  { id: 'pdftoblade', label: 'pdftoblade.app.vz.gay', href: 'https://pdftoblade.app.vz.gay' },
  { id: 'marimenulis', label: 'marimenulis.web.id', href: 'https://www.marimenulis.web.id/' },
];

export function HeroSearch({
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  hubMode,
  onChangeHubMode,
  activeDomain,
  route,
  onNavigate,
  searchQuery,
  onSearchQueryChange,
  onOpenCommandPalette,
  onRecordShortcutLaunch,
}: HeroSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const t = UI_COPY[lang];
  const isHome = route.view === 'home';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleHomeClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate('/');
  };

  const DomainSwitcherControl = (
    <div
      role="group"
      aria-label={lang === 'id' ? 'Pilih Portal' : 'Switch Portal'}
      className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#191D26] border border-slate-200/80 dark:border-[#262B38]"
    >
      <button
        type="button"
        onClick={() => onChangeHubMode('app')}
        aria-pressed={hubMode === 'app'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
          hubMode === 'app'
            ? 'bg-white dark:bg-[#242A37] text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span>app.vz.gay</span>
      </button>
      <button
        type="button"
        onClick={() => onChangeHubMode('play')}
        aria-pressed={hubMode === 'play'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
          hubMode === 'play'
            ? 'bg-white dark:bg-[#242A37] text-blue-600 dark:text-blue-400 shadow-xs font-semibold'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        <Gamepad2 className="w-3.5 h-3.5" />
        <span>play.vz.gay</span>
      </button>
    </div>
  );

  // Compact Search Header for sub-routes (/services, /desk, /live-domains, /about)
  if (!isHome) {
    return (
      <section
        id="top"
        className="border-b border-slate-200 dark:border-[#232732] bg-white dark:bg-[#101319]"
      >
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 max-w-2xl">
            <a
              href="/"
              onClick={handleHomeClick}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#181C25] hover:bg-slate-200 dark:hover:bg-[#222836] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.nav.hub}</span>
            </a>

            <form
              action="https://search.vz.gay/search"
              method="GET"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-0"
            >
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A303E] focus-within:border-blue-600 dark:focus-within:border-blue-500 transition-colors">
                <div className="pl-2.5 text-slate-400 dark:text-slate-500 shrink-0">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  ref={inputRef}
                  type="text"
                  name="q"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder={
                    hubMode === 'play' ? t.hub.searchPlaceholderPlay : t.hub.searchPlaceholderApp
                  }
                  aria-label={t.hub.searchPlaceholderApp}
                  className="w-full min-w-0 bg-transparent py-1.5 px-1 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                />
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange('')}
                    aria-label={t.hero.searchClear}
                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  title={t.hub.cmdKLabel}
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1 font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-200/70 dark:bg-[#191E29] hover:text-slate-900 dark:hover:text-white rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Command className="w-3 h-3" />
                  <span>K</span>
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.hero.searchSubmit}
                </button>
              </div>
            </form>
          </div>

          {/* Right: Desktop-only Domain Switcher, Language & Theme Switchers */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            {DomainSwitcherControl}

            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#191D26] border border-slate-200/80 dark:border-[#262B38]"
            >
              <button
                type="button"
                onClick={() => onChangeLang('id')}
                aria-pressed={lang === 'id'}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'id'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.controls.langId}
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.controls.langEn}
              </button>
            </div>

            <div
              role="group"
              aria-label="Theme"
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#191D26] border border-slate-200/80 dark:border-[#262B38]"
            >
              <button
                type="button"
                onClick={() => onChangeTheme('system')}
                aria-pressed={theme === 'system'}
                aria-label={t.controls.themeSystem}
                title={t.controls.themeSystem}
                className={`inline-flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                  theme === 'system'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                aria-pressed={theme === 'light'}
                aria-label={t.controls.themeLight}
                title={t.controls.themeLight}
                className={`inline-flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                aria-pressed={theme === 'dark'}
                aria-label={t.controls.themeDark}
                title={t.controls.themeDark}
                className={`inline-flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const shortcuts = hubMode === 'play' ? PLAY_SHORTCUTS : APP_SHORTCUTS;
  const heroTitle = hubMode === 'play' ? t.hub.modePlayTitle : t.hub.modeAppTitle;
  const heroSubtitle = hubMode === 'play' ? t.hub.modePlaySubtitle : t.hub.modeAppSubtitle;
  const searchPlaceholder =
    hubMode === 'play' ? t.hub.searchPlaceholderPlay : t.hub.searchPlaceholderApp;

  // Full App Hub / Play Hub Hero on `/`
  return (
    <section
      id="top"
      className="border-b border-slate-200 dark:border-[#232732] bg-white dark:bg-[#101319]"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 sm:pt-5 pb-8 sm:pb-12">
        {/* Workspace Utility Row: Portal Switcher + Language (ID/EN) + Theme */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-7 border-b border-slate-100 dark:border-[#1D212B]">
          <div className="flex flex-wrap items-center gap-3">
            {DomainSwitcherControl}
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#191D26] border border-slate-200/80 dark:border-[#262B38]"
            >
              <button
                type="button"
                onClick={() => onChangeLang('id')}
                aria-pressed={lang === 'id'}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'id'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.controls.langId}
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === 'en'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.controls.langEn}
              </button>
            </div>

            <div
              role="group"
              aria-label="Theme"
              className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#191D26] border border-slate-200/80 dark:border-[#262B38]"
            >
              <button
                type="button"
                onClick={() => onChangeTheme('system')}
                aria-pressed={theme === 'system'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  theme === 'system'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{t.controls.themeSystem}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                aria-pressed={theme === 'light'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  theme === 'light'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{t.controls.themeLight}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                aria-pressed={theme === 'dark'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-white dark:bg-[#242A37] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{t.controls.themeDark}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Focal Block: Host-Aware Headline + Omni-Search & Cmd/Ctrl+K Trigger */}
        <div className="mt-7 sm:mt-9 max-w-3xl mx-auto text-center">
          <p className="font-mono text-xs font-medium text-blue-600 dark:text-blue-400 mb-2">
            {activeDomain} · vz.gay
          </p>
          <h1
            className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance"
            style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.95rem)', lineHeight: 1.15 }}
          >
            {heroTitle}
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
            {heroSubtitle}
          </p>

          <form
            action="https://search.vz.gay/search"
            method="GET"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 sm:mt-7"
          >
            <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A303E] focus-within:border-blue-600 dark:focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-600/15 transition-all duration-150">
              <div className="pl-2.5 sm:pl-3 text-slate-400 dark:text-slate-500 shrink-0">
                <Search className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <input
                ref={inputRef}
                type="text"
                name="q"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="w-full min-w-0 bg-transparent py-2 sm:py-2.5 px-1 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label={t.hero.searchClear}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-200/75 hover:bg-slate-200 dark:bg-[#191E2A] dark:hover:bg-[#23293A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Command className="w-3.5 h-3.5" />
                <span className="font-mono">K</span>
              </button>
              <button
                type="submit"
                className="px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.hero.searchSubmit}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {t.hero.searchHint}
            </p>
          </form>
        </div>

        {/* Quick-Launch Ecosystem Strip */}
        <div className="mt-7 sm:mt-9 pt-5 border-t border-slate-200/80 dark:border-[#232732] flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 gap-y-2 text-xs sm:text-sm">
          <span className="text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap shrink-0">
            {t.hub.quickLaunchLabel}
          </span>
          {shortcuts.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRecordShortcutLaunch(item.id)}
              className="inline-flex items-center gap-1 font-mono text-xs text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <span>{item.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
