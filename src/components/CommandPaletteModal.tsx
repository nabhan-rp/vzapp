import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Gamepad2,
  Globe,
  LayoutGrid,
  Search,
  ShieldCheck,
  Star,
  UserRound,
  X,
} from 'lucide-react';
import {
  GAMES_DASHBOARD_URL,
  MAIN_PORTAL_URL,
  getCatalogForMode,
  hubItemToServiceSpec,
  type HubAppItem,
} from '../data/hubCatalog';
import { UI_COPY, type Language } from '../data/i18n';
import type { VzService } from '../data/services';
import type { HubMode } from '../hooks/useHubMode';
import { ServiceIcon } from './ServiceIcon';

interface CommandPaletteModalProps {
  isOpen: boolean;
  lang: Language;
  hubMode: HubMode;
  accountPortalUrl: string;
  isPinned: (id: string) => boolean;
  onTogglePin: (id: string) => void;
  onRecordLaunch: (id: string) => void;
  onSelectHubMode: (mode: HubMode) => void;
  onSelectService: (svc: VzService) => void;
  onOpenAccount: () => void;
  onClose: () => void;
}

type PaletteActionItem =
  | {
      kind: 'command';
      id: string;
      label: string;
      meta: string;
      icon: 'app' | 'play' | 'games' | 'portal' | 'account' | 'profile';
      external?: boolean;
      run: () => void;
    }
  | {
      kind: 'app';
      id: string;
      item: HubAppItem;
    };

export function CommandPaletteModal({
  isOpen,
  lang,
  hubMode,
  accountPortalUrl,
  isPinned,
  onTogglePin,
  onRecordLaunch,
  onSelectHubMode,
  onSelectService,
  onOpenAccount,
  onClose,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = UI_COPY[lang];

  const scopedCatalog = useMemo(() => getCatalogForMode(hubMode), [hubMode]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    setQuery('');
    setActiveIndex(0);
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.cancelAnimationFrame(frame);
    };
  }, [isOpen]);

  const results = useMemo<PaletteActionItem[]>(() => {
    const q = query.trim().toLowerCase();

    const commands: PaletteActionItem[] = [
      {
        kind: 'command',
        id: 'cmd-switch-mode',
        label: hubMode === 'app' ? t.hub.palette.switchToPlay : t.hub.palette.switchToApp,
        meta: hubMode === 'app' ? 'play.vz.gay' : 'app.vz.gay',
        icon: hubMode === 'app' ? 'play' : 'app',
        run: () => {
          onClose();
          onSelectHubMode(hubMode === 'app' ? 'play' : 'app');
        },
      },
      {
        kind: 'command',
        id: 'cmd-games-dashboard',
        label: t.hub.palette.openGamesDashboard,
        meta: 'games.vz.gay',
        icon: 'games',
        external: true,
        run: () => {
          onRecordLaunch('games-dashboard');
          window.open(GAMES_DASHBOARD_URL, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        kind: 'command',
        id: 'cmd-main-portal',
        label: t.hub.palette.openMainPortal,
        meta: 'vz.gay',
        icon: 'portal',
        external: true,
        run: () => {
          window.open(MAIN_PORTAL_URL, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
      {
        kind: 'command',
        id: 'cmd-account',
        label: t.hub.palette.openAccount,
        meta: 'accounts.vz.gay',
        icon: 'account',
        run: () => {
          onClose();
          onOpenAccount();
        },
      },
      {
        kind: 'command',
        id: 'cmd-myaccount',
        label: t.hub.palette.openMyAccount,
        meta: 'myaccount.vz.gay',
        icon: 'profile',
        external: true,
        run: () => {
          window.open(accountPortalUrl, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
    ];

    const matchedApps = scopedCatalog
      .filter((item) => {
        if (!q) return true;
        const haystack = [
          item.name[lang],
          item.primaryDomain,
          ...(item.altDomains ?? []),
          item.shortType[lang],
          item.description[lang],
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const aPin = isPinned(a.id) ? 1 : 0;
        const bPin = isPinned(b.id) ? 1 : 0;
        if (aPin !== bPin) return bPin - aPin;

        const aLive = a.status === 'live' ? 1 : 0;
        const bLive = b.status === 'live' ? 1 : 0;
        if (aLive !== bLive) return bLive - aLive;
        return 0;
      })
      .map<PaletteActionItem>((item) => ({
        kind: 'app',
        id: item.id,
        item,
      }));

    const matchedCommands = q
      ? commands.filter(
          (cmd) =>
            cmd.kind === 'command' &&
            `${cmd.label} ${cmd.meta}`.toLowerCase().includes(q)
        )
      : commands;

    return [...matchedApps, ...matchedCommands];
  }, [
    query,
    hubMode,
    scopedCatalog,
    lang,
    isPinned,
    t.hub.palette,
    onSelectHubMode,
    onRecordLaunch,
    onClose,
    onOpenAccount,
    accountPortalUrl,
  ]);

  useEffect(() => {
    if (activeIndex >= results.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, results.length]);

  const executeEntry = useCallback(
    (entry: PaletteActionItem) => {
      if (entry.kind === 'command') {
        entry.run();
        return;
      }

      const { item } = entry;
      if (item.status === 'live' || item.openInNewWindowEvenInDev) {
        onRecordLaunch(item.id);
        window.open(item.launchUrl, '_blank', 'noopener,noreferrer');
        onClose();
        return;
      }

      onClose();
      onSelectService(hubItemToServiceSpec(item));
    },
    [onRecordLaunch, onClose, onSelectService]
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
        return;
      }
      if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        executeEntry(results[activeIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, activeIndex, executeEntry, onClose]);

  if (!isOpen) return null;

  const renderCommandIcon = (icon: 'app' | 'play' | 'games' | 'portal' | 'account' | 'profile') => {
    switch (icon) {
      case 'app':
        return <LayoutGrid className="w-4 h-4" />;
      case 'play':
      case 'games':
        return <Gamepad2 className="w-4 h-4" />;
      case 'portal':
        return <Globe className="w-4 h-4" />;
      case 'account':
        return <ShieldCheck className="w-4 h-4" />;
      case 'profile':
        return <UserRound className="w-4 h-4" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.hub.cmdKLabel}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#262C3A] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-[#232732]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={t.hub.palette.placeholder}
            className="w-full bg-transparent text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.serviceModal.close}
            className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[58vh] overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E232D]">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.hub.palette.noResults}
            </div>
          ) : (
            results.map((entry, idx) => {
              const isSelected = idx === activeIndex;
              if (entry.kind === 'command') {
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeEntry(entry)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-500/12'
                        : 'hover:bg-slate-50 dark:hover:bg-[#171B24]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#1C212D] text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                        {renderCommandIcon(entry.icon)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {entry.label}
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                          {entry.meta}
                        </div>
                      </div>
                    </div>
                    {entry.external ? (
                      <ArrowUpRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              }

              const { item } = entry;
              const pinned = isPinned(item.id);
              const opensExternal =
                item.status === 'live' || Boolean(item.openInNewWindowEvenInDev);
              const statusText =
                item.status === 'live'
                  ? t.hub.statusLive
                  : item.status === 'development'
                    ? t.hub.gameBannerStatus
                    : t.directory.statusLabels[item.status];

              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-500/12'
                      : 'hover:bg-slate-50 dark:hover:bg-[#171B24]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => executeEntry(entry)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <ServiceIcon name={item.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.name[lang]}
                        </span>
                        <span className="font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                          {item.primaryDomain}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span
                          className={
                            item.status === 'live'
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {statusText}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.shortType[lang]}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTogglePin(item.id);
                      }}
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
                    {opensExternal ? (
                      <ArrowUpRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#0E1117] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-4 font-mono">
            <span>↑↓ {t.hub.palette.hintNavigate}</span>
            <span>Enter {t.hub.palette.hintLaunch}</span>
            <span>Esc {t.hub.palette.hintClose}</span>
          </div>
          <span className="font-mono text-[11px] tabular-nums">{scopedCatalog.length} items</span>
        </div>
      </div>
    </div>
  );
}
