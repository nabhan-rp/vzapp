import { useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  Clock,
  Gamepad2,
  Globe,
  Info,
  LayoutGrid,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {
  HUB_CATALOG,
  hubItemToServiceSpec,
  type HubAppItem,
  type HubGroup,
} from '../data/hubCatalog';
import { UI_COPY, type Language } from '../data/i18n';
import type { ServiceCategory, ServiceStatus, VzService } from '../data/services';
import type { RecentLaunchEntry } from '../hooks/useHubLauncherState';
import type { HubMode } from '../hooks/useHubMode';
import { ServiceIcon } from './ServiceIcon';

export type HubCategoryFilter = 'all' | HubGroup | Exclude<ServiceCategory, never>;
export type HubStatusFilter = 'all' | ServiceStatus;

interface AppHubDashboardProps {
  lang: Language;
  hubMode: HubMode;
  searchQuery: string;
  isVerifiedAdult21: boolean;
  pinnedIds: string[];
  recentLaunches: RecentLaunchEntry[];
  isPinned: (id: string) => boolean;
  onTogglePin: (id: string) => void;
  onRecordLaunch: (id: string) => void;
  onClearRecent: () => void;
  onNavigate: (to: string) => void;
  onSelectService: (service: VzService) => void;
}

export function AppHubDashboard({
  lang,
  hubMode,
  searchQuery,
  isVerifiedAdult21,
  pinnedIds,
  recentLaunches,
  isPinned,
  onTogglePin,
  onRecordLaunch,
  onClearRecent,
  onNavigate,
  onSelectService,
}: AppHubDashboardProps) {
  const t = UI_COPY[lang];
  const [categoryFilter, setCategoryFilter] = useState<HubCategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<HubStatusFilter>('all');

  const visibleCatalog = useMemo(() => {
    return HUB_CATALOG.filter((item) => !item.ageRestricted || isVerifiedAdult21);
  }, [isVerifiedAdult21]);

  const itemById = useMemo(() => {
    const map = new Map<string, HubAppItem>();
    for (const item of visibleCatalog) {
      map.set(item.id, item);
    }
    return map;
  }, [visibleCatalog]);

  const gameHubItem = itemById.get('game');

  const featuredItems = useMemo(() => {
    const picked = visibleCatalog.filter((item) =>
      hubMode === 'play' ? item.featuredInPlay : item.featuredInApp
    );
    if (hubMode === 'play') {
      return picked.filter((item) => item.id !== 'game');
    }
    return picked;
  }, [visibleCatalog, hubMode]);

  const pinnedItems = useMemo(
    () => pinnedIds.map((id) => itemById.get(id)).filter((x): x is HubAppItem => Boolean(x)),
    [pinnedIds, itemById]
  );

  const recentItems = useMemo(
    () =>
      recentLaunches
        .map((entry) => {
          const item = itemById.get(entry.id);
          return item ? { item, launchedAt: entry.launchedAt } : null;
        })
        .filter((x): x is { item: HubAppItem; launchedAt: number } => Boolean(x)),
    [recentLaunches, itemById]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesCategoryAndQuery = useMemo(() => {
    return visibleCatalog.filter((item) => {
      const catMatch =
        categoryFilter === 'all'
          ? true
          : item.hubGroup === categoryFilter || item.category === categoryFilter;
      if (!catMatch) return false;

      if (!normalizedQuery) return true;
      const haystack = [
        item.name[lang],
        item.primaryDomain,
        ...(item.altDomains ?? []),
        item.shortType[lang],
        item.description[lang],
        item.parentLabel ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [visibleCatalog, categoryFilter, normalizedQuery, lang]);

  const statusCounts = useMemo(() => {
    let live = 0;
    let development = 0;
    let comingSoon = 0;
    for (const item of matchesCategoryAndQuery) {
      if (item.status === 'live') live += 1;
      else if (item.status === 'development') development += 1;
      else if (item.status === 'coming_soon') comingSoon += 1;
    }
    return {
      all: matchesCategoryAndQuery.length,
      live,
      development,
      coming_soon: comingSoon,
    };
  }, [matchesCategoryAndQuery]);

  const filteredItems = useMemo(() => {
    const base =
      statusFilter === 'all'
        ? matchesCategoryAndQuery
        : matchesCategoryAndQuery.filter((item) => item.status === statusFilter);

    // Order intelligently for active domain mode when no explicit search/filter narrows it
    return [...base].sort((a, b) => {
      if (hubMode === 'play') {
        const aPlayPriority = a.id === 'game' ? 3 : a.hubGroup === 'games_play' ? 2 : 0;
        const bPlayPriority = b.id === 'game' ? 3 : b.hubGroup === 'games_play' ? 2 : 0;
        if (aPlayPriority !== bPlayPriority) return bPlayPriority - aPlayPriority;
      } else {
        const aAppPriority = a.hubGroup === 'apps_utilities' ? 2 : a.hubGroup === 'ai_code' ? 1 : 0;
        const bAppPriority = b.hubGroup === 'apps_utilities' ? 2 : b.hubGroup === 'ai_code' ? 1 : 0;
        if (aAppPriority !== bAppPriority) return bAppPriority - aAppPriority;
      }

      const rankStatus = (s: ServiceStatus) => (s === 'live' ? 2 : s === 'development' ? 1 : 0);
      return rankStatus(b.status) - rankStatus(a.status);
    });
  }, [matchesCategoryAndQuery, statusFilter, hubMode]);

  const categoryTabs: { id: HubCategoryFilter; label: string }[] = [
    { id: 'all', label: t.hub.categoryTabs.all },
    { id: 'apps_utilities', label: t.hub.categoryTabs.apps_utilities },
    { id: 'games_play', label: t.hub.categoryTabs.games_play },
    { id: 'ai_code', label: t.hub.categoryTabs.ai_code },
    { id: 'productivity', label: t.hub.categoryTabs.productivity },
    { id: 'web_business', label: t.hub.categoryTabs.web_business },
    { id: 'developer_cloud', label: t.hub.categoryTabs.developer_cloud },
    { id: 'media_content', label: t.hub.categoryTabs.media_content },
    { id: 'education', label: t.hub.categoryTabs.education },
    { id: 'system_community', label: t.hub.categoryTabs.system_community },
  ];

  const handleRouteClick = (e: MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(path);
  };

  const formatLaunchTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  const getStatusLabel = (item: HubAppItem) => {
    if (item.id === 'game' || item.status === 'development') {
      return item.id === 'game' ? t.hub.gameBannerStatus : t.directory.statusLabels.development;
    }
    if (item.status === 'live') return t.hub.statusLive;
    return t.directory.statusLabels.coming_soon;
  };

  const routeCards = [
    {
      path: '/services',
      icon: LayoutGrid,
      title: lang === 'id' ? 'Direktori Lengkap' : 'Full Directory',
      desc:
        lang === 'id'
          ? 'Seluruh layanan ekosistem dalam tampilan direktori terklasifikasi.'
          : 'Browse every ecosystem platform grouped by category.',
    },
    {
      path: '/desk',
      icon: Briefcase,
      title: 'VZ Desk (17 Apps)',
      desc:
        lang === 'id'
          ? 'Suite produktivitas dokumen, spreadsheet, 3D, desain, dan komunikasi.'
          : 'Productivity suite for docs, sheets, 3D, design, and chat.',
    },
    {
      path: '/live-domains',
      icon: Globe,
      title: lang === 'id' ? 'Direktori Domain Klien' : 'Custom Domain Directory',
      desc:
        lang === 'id'
          ? 'Daftar aplikasi aktif dan pilihan subdomain ekosistem vz.gay.'
          : 'Live sub-apps spotlight and custom domain options across vz.gay.',
    },
    {
      path: '/about',
      icon: ShieldCheck,
      title: lang === 'id' ? 'SSO & Mitra galbay' : 'SSO & galbay Partners',
      desc:
        lang === 'id'
          ? 'Integrasi accounts.vz.gay, myaccount.vz.gay, dan jajanserver.com.'
          : 'Auth0 SSO identity, account portal, and jajanserver.com.',
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-12">
      {/* 1. Host-Specific Lead Section (play.vz.gay vs app.vz.gay) */}
      {hubMode === 'play' ? (
        <section className="space-y-6">
          {/* Dedicated game.vz.gay (Under Development) Gateway Banner on Play Dashboard */}
          <div className="p-6 sm:p-7 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">
                  game.vz.gay
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  {t.hub.gameBannerStatus}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t.hub.gameBannerKicker}</span>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {t.hub.gameBannerTitle}
              </h2>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.hub.gameBannerDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {gameHubItem && (
                <button
                  type="button"
                  onClick={() => onSelectService(hubItemToServiceSpec(gameHubItem))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-[#1C212C] dark:hover:bg-[#252C3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                  <span>{t.hub.gameBannerSpecs}</span>
                </button>
              )}

              <a
                href="https://game.vz.gay"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onRecordLaunch('game')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>{t.hub.gameBannerCta}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Featured Interactive Experiences on play.vz.gay */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200 dark:border-[#232732]">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {t.hub.featuredPlayTitle}
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {t.hub.featuredPlaySubtitle}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {featuredItems.map((item) => {
                const pinned = isPinned(item.id);
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-500/50 dark:hover:border-blue-400/50 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <ServiceIcon name={item.iconName} className="w-4 h-4" />
                        </div>
                        <button
                          type="button"
                          onClick={() => onTogglePin(item.id)}
                          aria-pressed={pinned}
                          aria-label={pinned ? t.hub.unpinAction : t.hub.pinAction}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            pinned
                              ? 'text-amber-500 hover:text-amber-600'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${pinned ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <h3 className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                        {item.name[lang]}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                        {item.primaryDomain}
                      </p>
                      <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description[lang]}
                      </p>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-[#1E232D] flex items-center justify-between gap-2 text-xs">
                      <a
                        href={item.launchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onRecordLaunch(item.id)}
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <span>{t.hub.openApp}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectService(hubItemToServiceSpec(item))}
                        className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium cursor-pointer"
                      >
                        {t.hub.viewSpecs}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        /* app.vz.gay Spotlight */
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#232732]">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {t.hub.featuredAppTitle}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {t.hub.featuredAppSubtitle}
              </p>
            </div>
            <a
              href="https://game.vz.gay"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRecordLaunch('game')}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>game.vz.gay ({t.hub.gameBannerStatus})</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredItems.slice(0, 6).map((item) => {
              const pinned = isPinned(item.id);
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-500/50 dark:hover:border-blue-400/50 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <ServiceIcon name={item.iconName} className="w-4 h-4" />
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePin(item.id)}
                        aria-pressed={pinned}
                        aria-label={pinned ? t.hub.unpinAction : t.hub.pinAction}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          pinned
                            ? 'text-amber-500 hover:text-amber-600'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${pinned ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <h3 className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {item.name[lang]}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                      {item.primaryDomain}
                    </p>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description[lang]}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-[#1E232D] flex items-center justify-between gap-2 text-xs">
                    <a
                      href={item.launchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onRecordLaunch(item.id)}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <span>{t.hub.openApp}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectService(hubItemToServiceSpec(item))}
                      className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-medium cursor-pointer"
                    >
                      {t.hub.viewSpecs}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Pinned Favorites & Recently Launched Shelf */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Pinned Apps */}
        <div
          className={`${
            recentItems.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
          } p-5 sm:p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]`}
        >
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-[#1E232D]">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                {t.hub.pinnedTitle}
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {pinnedItems.length}
            </span>
          </div>

          {pinnedItems.length === 0 ? (
            <p className="mt-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {t.hub.pinnedEmpty}
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pinnedItems.map((item) => {
                const opensExternal =
                  item.status === 'live' || Boolean(item.openInNewWindowEvenInDev);
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-3"
                  >
                    {opensExternal ? (
                      <a
                        href={item.launchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onRecordLaunch(item.id)}
                        className="flex-1 min-w-0 flex items-center gap-3 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                          <ServiceIcon name={item.iconName} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                            {item.name[lang]}
                          </div>
                          <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                            {item.primaryDomain}
                          </div>
                        </div>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectService(hubItemToServiceSpec(item))}
                        className="flex-1 min-w-0 text-left flex items-center gap-3 group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1B202B] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                          <ServiceIcon name={item.iconName} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                            {item.name[lang]}
                          </div>
                          <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                            {item.primaryDomain}
                          </div>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onTogglePin(item.id)}
                      aria-label={t.hub.unpinAction}
                      className="p-1.5 text-amber-500 hover:text-amber-600 rounded-md cursor-pointer shrink-0"
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recently Launched */}
        {recentItems.length > 0 && (
          <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-[#1E232D]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  {t.hub.recentTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClearRecent}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.hub.clearRecent}</span>
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100 dark:divide-[#1E232D]">
              {recentItems.map(({ item, launchedAt }) => (
                <a
                  key={`${item.id}-${launchedAt}`}
                  href={item.launchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onRecordLaunch(item.id)}
                  className="py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ServiceIcon
                      name={item.iconName}
                      className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0"
                    />
                    <span className="text-sm font-medium text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                      {item.name[lang]}
                    </span>
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500 truncate hidden sm:inline">
                      {item.primaryDomain}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                      {formatLaunchTime(launchedAt)}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Full Ecosystem App Catalog with Category & Status Filters */}
      <section>
        <div className="pb-5 border-b border-slate-200 dark:border-[#232732] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {t.hub.catalogTitle}
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                {t.hub.catalogSubtitle}
              </p>
            </div>

            {/* Status Filter Segmented Control */}
            <div
              role="group"
              aria-label={t.hub.statusFilterLabel}
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#151922] border border-slate-200/80 dark:border-[#232732] self-start"
            >
              {(
                [
                  { id: 'all', label: t.hub.statusAll, count: statusCounts.all },
                  { id: 'live', label: t.hub.statusLive, count: statusCounts.live },
                  { id: 'development', label: t.hub.statusDev, count: statusCounts.development },
                  { id: 'coming_soon', label: t.hub.statusSoon, count: statusCounts.coming_soon },
                ] as { id: HubStatusFilter; label: string; count: number }[]
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[11px] opacity-70 tabular-nums">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Category Dropdown */}
          <div className="sm:hidden">
            <label htmlFor="hub-category-select" className="sr-only">
              {t.hub.catalogTitle}
            </label>
            <select
              id="hub-category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as HubCategoryFilter)}
              className="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl bg-white dark:bg-[#151922] border border-slate-300 dark:border-[#282E3D] text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
            >
              {categoryTabs.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop Category Tabs */}
          <div
            role="tablist"
            aria-label={t.hub.catalogTitle}
            className="hidden sm:flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#151922] border border-slate-200/80 dark:border-[#232732]"
          >
            {categoryTabs.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty State or App Grid */}
        {filteredItems.length === 0 ? (
          <div className="mt-8 p-10 rounded-xl border border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] text-center">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {t.hub.emptyTitle}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {t.hub.emptyDesc}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('all');
                  setStatusFilter('all');
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors cursor-pointer"
              >
                {t.hub.resetFilters}
              </button>
              {normalizedQuery && (
                <a
                  href={`https://search.vz.gay/search?q=${encodeURIComponent(searchQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-[#1D222E] dark:hover:bg-[#252C3B] rounded-lg transition-colors"
                >
                  <span>{t.directory.searchWebFallback}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const pinned = isPinned(item.id);
              const isLive = item.status === 'live';
              const opensExternal = isLive || Boolean(item.openInNewWindowEvenInDev);
              const statusText = getStatusLabel(item);

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-[#343B4C] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          isLive
                            ? 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'
                            : 'bg-slate-100 dark:bg-[#1C202B] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <ServiceIcon name={item.iconName} />
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePin(item.id)}
                        aria-pressed={pinned}
                        aria-label={pinned ? t.hub.unpinAction : t.hub.pinAction}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          pinned
                            ? 'text-amber-500 hover:text-amber-600'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${pinned ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white tracking-tight">
                      {item.name[lang]}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                      {item.primaryDomain}
                      {item.altDomains && item.altDomains.length > 0
                        ? ` · ${item.altDomains[0]}`
                        : ''}
                    </p>

                    {/* Zero-pill unboxed metadata */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-medium ${
                          item.status === 'live'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : item.status === 'coming_soon'
                              ? 'text-violet-700 dark:text-violet-400'
                              : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {statusText}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.shortType[lang]}</span>
                    </div>

                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description[lang]}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-[#1E232D] flex items-center justify-between gap-3 text-xs">
                    {opensExternal ? (
                      <a
                        href={item.launchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onRecordLaunch(item.id)}
                        className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>
                          {item.openInNewWindowEvenInDev ? t.hub.openNewWindow : t.hub.openApp}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectService(hubItemToServiceSpec(item))}
                        className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{t.directory.viewDetails}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {opensExternal && (
                      <button
                        type="button"
                        onClick={() => onSelectService(hubItemToServiceSpec(item))}
                        className="font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {t.hub.viewSpecs}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Ecosystem Sub-Views Gateway */}
      <section className="pt-8 border-t border-slate-200 dark:border-[#232732]">
        <div className="max-w-2xl">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {t.hub.routeGatewayTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {t.hub.routeGatewaySubtitle}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {routeCards.map((card) => {
            const IconComponent = card.icon;
            return (
              <a
                key={card.path}
                href={card.path}
                onClick={(e) => handleRouteClick(e, card.path)}
                className="group p-5 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-500/60 dark:hover:border-blue-400/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1C202B] text-slate-700 dark:text-slate-200 flex items-center justify-center">
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-xs text-slate-400 dark:text-slate-500">
                      {card.path}
                    </span>
                  </div>
                  <h3 className="mt-3.5 font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E232D] flex items-center justify-between text-xs font-medium text-blue-600 dark:text-blue-400">
                  <span>{card.path}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
}
