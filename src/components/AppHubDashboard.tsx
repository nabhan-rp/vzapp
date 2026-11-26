import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Gamepad2,
  Globe,
  Info,
  Star,
  Trash2,
} from 'lucide-react';
import {
  GAMES_DASHBOARD_URL,
  MAIN_PORTAL_URL,
  getCatalogForMode,
  hubItemToServiceSpec,
  type HubAppItem,
  type HubGroup,
} from '../data/hubCatalog';
import { UI_COPY, type Language } from '../data/i18n';
import type { ServiceStatus, VzService } from '../data/services';
import type { RecentLaunchEntry } from '../hooks/useHubLauncherState';
import type { HubMode } from '../hooks/useHubMode';
import { ServiceIcon } from './ServiceIcon';

export type HubCategoryFilter = 'all' | HubGroup;
export type HubStatusFilter = 'all' | 'live' | 'development';

interface AppHubDashboardProps {
  lang: Language;
  hubMode: HubMode;
  searchQuery: string;
  pinnedIds: string[];
  recentLaunches: RecentLaunchEntry[];
  isPinned: (id: string) => boolean;
  onTogglePin: (id: string) => void;
  onRecordLaunch: (id: string) => void;
  onClearRecent: () => void;
  onSelectService: (service: VzService) => void;
}

export function AppHubDashboard({
  lang,
  hubMode,
  searchQuery,
  pinnedIds,
  recentLaunches,
  isPinned,
  onTogglePin,
  onRecordLaunch,
  onClearRecent,
  onSelectService,
}: AppHubDashboardProps) {
  const t = UI_COPY[lang];
  const [categoryFilter, setCategoryFilter] = useState<HubCategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<HubStatusFilter>('all');

  // Reset Play-only filters when switching back to app.vz.gay mode
  useEffect(() => {
    if (hubMode === 'app') {
      if (categoryFilter === 'game_subdomain' || categoryFilter === 'games_dashboard') {
        setCategoryFilter('all');
      }
      if (statusFilter === 'development') {
        setStatusFilter('all');
      }
    }
  }, [hubMode, categoryFilter, statusFilter]);

  const visibleCatalog = useMemo(() => getCatalogForMode(hubMode), [hubMode]);

  const itemById = useMemo(() => {
    const map = new Map<string, HubAppItem>();
    for (const item of visibleCatalog) {
      map.set(item.id, item);
    }
    return map;
  }, [visibleCatalog]);

  const gamesDashboardItem = itemById.get('games-dashboard');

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
      if (categoryFilter !== 'all' && item.hubGroup !== categoryFilter) {
        return false;
      }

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
    for (const item of matchesCategoryAndQuery) {
      if (item.status === 'live') live += 1;
      else if (item.status === 'development') development += 1;
    }
    return {
      all: matchesCategoryAndQuery.length,
      live,
      development,
    };
  }, [matchesCategoryAndQuery]);

  const filteredItems = useMemo(() => {
    const base =
      statusFilter === 'all'
        ? matchesCategoryAndQuery
        : matchesCategoryAndQuery.filter((item) => item.status === statusFilter);

    return [...base].sort((a, b) => {
      if (hubMode === 'play') {
        const groupRank = (g: HubGroup) => {
          if (g === 'game_subdomain') return 4;
          if (g === 'games_dashboard') return 3;
          if (g === 'app_subdomain') return 2;
          return 1;
        };
        const diff = groupRank(b.hubGroup) - groupRank(a.hubGroup);
        if (diff !== 0) return diff;
      } else {
        const groupRank = (g: HubGroup) => (g === 'app_subdomain' ? 2 : 1);
        const diff = groupRank(b.hubGroup) - groupRank(a.hubGroup);
        if (diff !== 0) return diff;
      }

      const rankStatus = (s: ServiceStatus) => (s === 'live' ? 2 : s === 'development' ? 1 : 0);
      return rankStatus(b.status) - rankStatus(a.status);
    });
  }, [matchesCategoryAndQuery, statusFilter, hubMode]);

  const categoryTabs = useMemo<{ id: HubCategoryFilter; label: string }[]>(() => {
    const base: { id: HubCategoryFilter; label: string }[] = [
      { id: 'all', label: t.hub.categoryTabs.all },
      { id: 'app_subdomain', label: t.hub.categoryTabs.app_subdomain },
      { id: 'custom_domain', label: t.hub.categoryTabs.custom_domain },
    ];
    if (hubMode === 'play') {
      base.push(
        { id: 'game_subdomain', label: t.hub.categoryTabs.game_subdomain },
        { id: 'games_dashboard', label: t.hub.categoryTabs.games_dashboard }
      );
    }
    return base;
  }, [hubMode, t.hub.categoryTabs]);

  const statusTabs = useMemo<{ id: HubStatusFilter; label: string; count: number }[]>(() => {
    const tabs: { id: HubStatusFilter; label: string; count: number }[] = [
      { id: 'all', label: t.hub.statusAll, count: statusCounts.all },
      { id: 'live', label: t.hub.statusLive, count: statusCounts.live },
    ];
    if (hubMode === 'play') {
      tabs.push({
        id: 'development',
        label: t.hub.statusDev,
        count: statusCounts.development,
      });
    }
    return tabs;
  }, [hubMode, statusCounts, t.hub.statusAll, t.hub.statusLive, t.hub.statusDev]);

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
    if (item.status === 'live') return t.hub.statusLive;
    if (item.status === 'development') return t.hub.gameBannerStatus;
    return t.directory.statusLabels.coming_soon;
  };

  const getLaunchCtaLabel = (item: HubAppItem) => {
    if (item.openInNewWindowEvenInDev) return t.hub.openNewWindow;
    if (item.hubGroup === 'game_subdomain') return t.hub.openGame;
    return t.hub.openApp;
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-12">
      {/* 1. Dedicated games.vz.gay Gateway Banner on play.vz.gay */}
      {hubMode === 'play' && (
        <section>
          <div className="p-6 sm:p-7 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">
                  games.vz.gay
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
              {gamesDashboardItem && (
                <button
                  type="button"
                  onClick={() => onSelectService(hubItemToServiceSpec(gamesDashboardItem))}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-[#1C212C] dark:hover:bg-[#252C3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Info className="w-4 h-4" />
                  <span>{t.hub.gameBannerSpecs}</span>
                </button>
              )}

              <a
                href={GAMES_DASHBOARD_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onRecordLaunch('games-dashboard')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>{t.hub.gameBannerCta}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* 2. Pinned Favorites & Recently Launched Shelf */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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
              {pinnedItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-3"
                >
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

                  <button
                    type="button"
                    onClick={() => onTogglePin(item.id)}
                    aria-label={t.hub.unpinAction}
                    className="p-1.5 text-amber-500 hover:text-amber-600 rounded-md cursor-pointer shrink-0"
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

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

      {/* 3. Focused Catalog Grid */}
      <section>
        <div className="pb-5 border-b border-slate-200 dark:border-[#232732] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {hubMode === 'play' ? t.hub.catalogTitlePlay : t.hub.catalogTitleApp}
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-300">
                {hubMode === 'play' ? t.hub.catalogSubtitlePlay : t.hub.catalogSubtitleApp}
              </p>
            </div>

            {/* Status Filter Segmented Control */}
            <div
              role="group"
              aria-label={t.hub.statusFilterLabel}
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#151922] border border-slate-200/80 dark:border-[#232732] self-start"
            >
              {statusTabs.map((tab) => {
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

          {/* Mobile Domain-Group Dropdown */}
          <div className="sm:hidden">
            <label htmlFor="hub-category-select" className="sr-only">
              {hubMode === 'play' ? t.hub.catalogTitlePlay : t.hub.catalogTitleApp}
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

          {/* Desktop Domain-Group Tabs */}
          <div
            role="tablist"
            aria-label={hubMode === 'play' ? t.hub.catalogTitlePlay : t.hub.catalogTitleApp}
            className="hidden sm:inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#151922] border border-slate-200/80 dark:border-[#232732]"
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
                    </p>
                    {item.altDomains && item.altDomains.length > 0 && (
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {lang === 'id' ? 'Mirror:' : 'Mirror:'}{' '}
                        <a
                          href={`https://${item.altDomains[0]}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onRecordLaunch(item.id)}
                          className="hover:text-blue-600 dark:hover:text-blue-400 underline underline-offset-2"
                        >
                          {item.altDomains[0]}
                        </a>
                      </p>
                    )}

                    {/* Zero-pill unboxed metadata */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-medium ${
                          isLive
                            ? 'text-emerald-700 dark:text-emerald-400'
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
                    <a
                      href={item.launchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onRecordLaunch(item.id)}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <span>{getLaunchCtaLabel(item)}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onSelectService(hubItemToServiceSpec(item))}
                      className="font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {t.hub.viewSpecs}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Ecosystem Gateways (vz.gay Main Portal + games.vz.gay Games Dashboard) */}
      <section className="pt-8 border-t border-slate-200 dark:border-[#232732]">
        <div className="max-w-2xl">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {t.hub.ecosystemBridgeTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {t.hub.ecosystemBridgeSubtitle}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <a
            href={MAIN_PORTAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group p-5 sm:p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-500/60 dark:hover:border-blue-400/60 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-[#1C202B] text-slate-700 dark:text-slate-200 flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  vz.gay
                </span>
              </div>
              <h3 className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.hub.mainPortalCardTitle}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.hub.mainPortalCardDesc}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E232D] flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>{t.hub.mainPortalCardCta}</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </a>

          <a
            href={GAMES_DASHBOARD_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onRecordLaunch('games-dashboard')}
            className="group p-5 sm:p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] hover:border-blue-500/60 dark:hover:border-blue-400/60 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Gamepad2 className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-mono text-blue-600 dark:text-blue-400">games.vz.gay</span>
                  <span className="text-slate-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    {t.hub.gameBannerStatus}
                  </span>
                </div>
              </div>
              <h3 className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.hub.gamesCardTitle}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.hub.gamesCardDesc}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1E232D] flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>{t.hub.gamesCardCta}</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </a>
        </div>
      </section>
    </div>
  );
}
