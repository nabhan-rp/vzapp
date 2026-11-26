import { useCallback, useEffect, useState } from 'react';

export type RoutePath = '/' | '/apps' | '/play';

export interface ParsedRoute {
  pathname: RoutePath;
}

export function parsePathname(rawPathname: string): ParsedRoute {
  const clean = rawPathname.replace(/\/+$/, '') || '/';
  if (clean === '/play' || clean.startsWith('/play/')) {
    return { pathname: '/play' };
  }
  if (clean === '/apps' || clean.startsWith('/apps/')) {
    return { pathname: '/apps' };
  }
  return { pathname: '/' };
}

export function usePathRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    if (typeof window === 'undefined') return;
    const target = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
      setPathname(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const route = parsePathname(pathname);

  return {
    route,
    navigate,
  };
}
