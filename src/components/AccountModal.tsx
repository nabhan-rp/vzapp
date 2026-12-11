import { useEffect } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { isSafeHttpsUrl } from '../config/vzAccount';
import { useVzAuth } from '../contexts/VzAuthContext';
import { UI_COPY, type Language } from '../data/i18n';

interface AccountModalProps {
  isOpen: boolean;
  lang: Language;
  activeDomain: string;
  accountsDomain: string;
  accountPortalUrl: string;
  onClose: () => void;
}

function getInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return 'VZ';
  const cleaned = nameOrEmail.trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function AccountModal({
  isOpen,
  lang,
  activeDomain,
  accountsDomain,
  accountPortalUrl,
  onClose,
}: AccountModalProps) {
  const t = UI_COPY[lang].accountModal;
  const { isLoading, isAuthenticated, error, user, login, signup, logout } = useVzAuth();

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLogin = () => {
    void login({ returnTo: '/' });
  };

  const handleSignup = () => {
    void signup({ returnTo: '/' });
  };

  const handleLogout = () => {
    logout();
    onClose();
  };

  const safeAvatarUrl = isSafeHttpsUrl(user?.picture) ? user.picture : null;
  const displayName = user?.name || user?.username || user?.vzMail || user?.primaryEmail || 'VZ Member';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#262C3A] shadow-xl p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#232732]">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="account-modal-title"
                className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {t.title}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {t.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div className="min-w-0">
                <span className="font-semibold">{t.authErrorPrefix}</span>{' '}
                <span className="break-words">{error}</span>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
              <p className="text-sm">{t.loadingText}</p>
            </div>
          ) : isAuthenticated && user ? (
            <>
              {/* Authenticated User Profile Card */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] space-y-4">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  {t.profileTitle}
                </div>

                <div className="flex items-center gap-3.5">
                  {safeAvatarUrl ? (
                    <img
                      src={safeAvatarUrl}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-[#2A303E] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-display font-bold text-sm flex items-center justify-center shrink-0">
                      {getInitials(displayName)}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                      {displayName}
                    </div>
                    {user.primaryEmail && (
                      <div className="font-mono text-xs text-slate-600 dark:text-slate-300 truncate">
                        {user.primaryEmail}
                      </div>
                    )}
                    {user.vzMail && user.vzMail !== user.primaryEmail && (
                      <div className="font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                        {user.vzMail}
                      </div>
                    )}
                    <div className="mt-1 inline-flex items-center gap-1.5 text-xs">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${
                          user.emailVerified
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <span
                        className={
                          user.emailVerified
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-amber-700 dark:text-amber-400 font-medium'
                        }
                      >
                        {user.emailVerified
                          ? t.emailVerifiedLabel
                          : t.emailUnverifiedLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <a
                  href={accountPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-xl transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{t.manageProfileCta}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>

              <div className="space-y-2">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.activePortalLabel}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400">
                    {activeDomain}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.accountsDomainLabel}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                    {accountsDomain}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.isolatedSessionNote}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.howItWorks}
              </p>

              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.activePortalLabel}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400">
                    {activeDomain}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.accountsDomainLabel}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                    {accountsDomain}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {t.dashboardLabel}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                    myaccount.vz.gay
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.isolatedSessionNote}
              </p>

              {/* Akun VZ Sign-In & Sign-Up Actions */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleLogin}
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 rounded-xl transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t.loginButton}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignup}
                  className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 hover:bg-slate-200 dark:bg-[#1E232F] dark:hover:bg-[#272D3C] rounded-xl transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.signupButton}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-[#232732] flex flex-wrap items-center justify-between gap-3">
          <a
            href={accountPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>{t.openDashboard}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-300 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-950/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOutButton}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-[#1E232F] dark:hover:bg-[#272D3C] rounded-lg transition-colors cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
