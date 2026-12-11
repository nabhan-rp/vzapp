import type { EdgeEnv } from './edge/types';
import {
  handleGetAuthMe,
  handleGetUserCollection,
  handlePutUserCollection,
} from './edge/userCollection';
import { handleInternalUserSummary } from './edge/userSummary';
import { handleOidcTokenExchange } from './edge/vzAuth';

export interface AssetsFetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

export interface WorkerEnv extends EdgeEnv {
  ASSETS: AssetsFetcher;
}

type HubDomainMode = 'app' | 'play';

function resolveHubMode(hostname: string): HubDomainMode {
  const host = hostname.toLowerCase().split(':')[0];
  if (host === 'play.vz.gay' || host.endsWith('.play.vz.gay')) {
    return 'play';
  }
  return 'app';
}

function getCanonicalOrigin(mode: HubDomainMode, env: WorkerEnv, requestHost: string): string {
  const cleanHost = requestHost.toLowerCase().split(':')[0];
  if (cleanHost === 'play.vz.gay' || cleanHost === 'app.vz.gay' || cleanHost === 'vz.gay') {
    return `https://${cleanHost}`;
  }
  const configured = mode === 'play' ? env.PLAY_DOMAIN || 'play.vz.gay' : env.APP_DOMAIN || 'app.vz.gay';
  return `https://${configured}`;
}

function buildHubSeoMetadata(mode: HubDomainMode, origin: string, pathname: string) {
  const canonicalUrl = `${origin}${pathname === '/' ? '/' : pathname}`;
  if (mode === 'play') {
    return {
      title: 'VZ Play — Game Interaktif & Aplikasi Web Ekosistem vz.gay',
      description:
        'Jelajahi VZ Play (play.vz.gay): mainkan game *.game.vz.gay, buka aplikasi *.app.vz.gay, serta akses gerbang menuju dasbor mini-games games.vz.gay.',
      canonicalUrl,
      siteName: 'play.vz.gay',
    };
  }
  return {
    title: 'VZ App Hub — Aplikasi Web & Utilitas Ekosistem vz.gay',
    description:
      'Buka VZ App Hub (app.vz.gay): akses cepat aplikasi *.app.vz.gay seperti MyVault, PDF to Blade, DirectQR, dan aplikasi web pilihan ekosistem vz.gay.',
    canonicalUrl,
    siteName: 'app.vz.gay',
  };
}

function injectHostMetadata(html: string, mode: HubDomainMode, origin: string, pathname: string): string {
  const seo = buildHubSeoMetadata(mode, origin, pathname);
  const escapedTitle = seo.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escapedDesc = seo.description.replace(/"/g, '&quot;');

  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapedDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${seo.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:site_name" content="${seo.siteName}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${seo.canonicalUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapedTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapedDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapedTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapedDesc}" />`
    );
}

async function handleApiHub(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || url.hostname;
  const mode = resolveHubMode(host);

  return new Response(
    JSON.stringify({
      activeMode: mode,
      domains: {
        app: env.APP_DOMAIN || 'app.vz.gay',
        play: env.PLAY_DOMAIN || 'play.vz.gay',
        games: env.GAME_DOMAIN || 'games.vz.gay',
        portal: 'vz.gay',
      },
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}

async function handleApiServices(env: WorkerEnv): Promise<Response> {
  const cacheKey = 'portal:services:v2';

  if (env.PORTAL_KV) {
    try {
      const cached = await env.PORTAL_KV.get(cacheKey, 'json');
      if (cached) {
        return new Response(JSON.stringify({ services: cached }), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=60, s-maxage=300',
          },
        });
      }
    } catch {
      // Fallback
    }
  }

  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(
        'SELECT * FROM services ORDER BY sort_order ASC'
      ).all();

      if (results.length > 0 && env.PORTAL_KV) {
        await env.PORTAL_KV.put(cacheKey, JSON.stringify(results), {
          expirationTtl: 300,
        });
      }

      return new Response(JSON.stringify({ services: results }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=60, s-maxage=300',
        },
      });
    } catch {
      // Fallback
    }
  }

  return new Response(
    JSON.stringify({
      services: [],
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}

async function handleApiRedirects(env: WorkerEnv): Promise<Response> {
  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(
        'SELECT id, source_host, target_url, service_id FROM redirect_rules'
      ).all();
      return new Response(JSON.stringify({ redirects: results }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      });
    } catch {
      // Fallback
    }
  }

  return new Response(
    JSON.stringify({
      redirects: [
        {
          id: 'redir-app-play',
          source_host: 'app.vz.gay/play',
          target_url: 'https://play.vz.gay/',
          service_id: 'play-hub',
        },
        {
          id: 'redir-play-apps',
          source_host: 'play.vz.gay/apps',
          target_url: 'https://app.vz.gay/',
          service_id: 'app-hub',
        },
      ],
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
}

async function handleApiAssets(pathname: string, env: WorkerEnv): Promise<Response> {
  const objectKey = pathname.replace(/^\/api\/assets\/?/, '');
  if (!objectKey || !env.ASSETS_BUCKET) {
    return new Response('Not Found', { status: 404 });
  }

  const object = await env.ASSETS_BUCKET.get(objectKey);
  if (!object) {
    return new Response('Not Found', { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  return new Response(object.body, { headers });
}

function handleDynamicRobots(origin: string): Response {
  const body = `User-agent: *\nAllow: /\nDisallow: /internal/\nDisallow: /auth/\n\nSitemap: ${origin}/sitemap.xml\n`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

function handleDynamicSitemap(origin: string): Response {
  const routes = [{ path: '/', freq: 'weekly', priority: '1.0' }];
  const urls = routes
    .map(
      (r) =>
        `  <url>\n    <loc>${origin}${r.path}</loc>\n    <changefreq>${r.freq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const host = request.headers.get('x-forwarded-host') || url.hostname;
    const cleanHost = host.toLowerCase().split(':')[0];
    const mode = resolveHubMode(host);
    const origin = getCanonicalOrigin(mode, env, host);
    const appDomain = env.APP_DOMAIN || 'app.vz.gay';
    const playDomain = env.PLAY_DOMAIN || 'play.vz.gay';

    // 0. Internal Read-Only Endpoint for myaccount.vz.gay (vzdashboard)
    if (pathname === '/internal/v1/user-summary') {
      return handleInternalUserSummary(request, env);
    }

    // Redirect legacy /play or /apps paths to their dedicated domain root on production hosts
    if (cleanHost === appDomain || cleanHost === playDomain) {
      if ((pathname === '/play' || pathname === '/play/') && cleanHost !== playDomain) {
        return Response.redirect(`https://${playDomain}/`, 302);
      }
      if ((pathname === '/apps' || pathname === '/apps/') && cleanHost !== appDomain) {
        return Response.redirect(`https://${appDomain}/`, 302);
      }
    }

    // 1. Auth & User Collection API Routes (OIDC PKCE + JWKS / VZACCOUNTS Binding)
    if (pathname === '/api/auth/token') {
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      return handleOidcTokenExchange(request, env);
    }
    if (pathname === '/api/auth/me') {
      if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      return handleGetAuthMe(request, env);
    }
    if (pathname === '/api/me/collection') {
      if (request.method === 'GET') {
        return handleGetUserCollection(request, env);
      }
      if (request.method === 'PUT') {
        return handlePutUserCollection(request, env);
      }
      return new Response('Method Not Allowed', { status: 405 });
    }

    // 2. Public Hub Edge API Routes
    if (pathname === '/api/hub') {
      return handleApiHub(request, env);
    }
    if (pathname === '/api/services') {
      return handleApiServices(env);
    }
    if (pathname === '/api/redirects') {
      return handleApiRedirects(env);
    }
    if (pathname.startsWith('/api/assets/')) {
      return handleApiAssets(pathname, env);
    }

    // 3. Host-Aware Robots & Sitemap for 2-in-1 Domains (app.vz.gay & play.vz.gay)
    if (pathname === '/robots.txt') {
      return handleDynamicRobots(origin);
    }
    if (pathname === '/sitemap.xml') {
      return handleDynamicSitemap(origin);
    }

    // 4. Serve Static SPA Assets + Host-Aware HTML Meta Injection
    let assetResponse = await env.ASSETS.fetch(request);

    if (assetResponse.status === 404 && !pathname.includes('.')) {
      const indexUrl = new URL('/index.html', url.origin);
      assetResponse = await env.ASSETS.fetch(new Request(indexUrl.toString(), request));
    }

    const contentType = assetResponse.headers.get('Content-Type') || '';
    if (contentType.includes('text/html')) {
      const rawHtml = await assetResponse.text();
      const rewrittenHtml = injectHostMetadata(rawHtml, mode, origin, pathname);
      const headers = new Headers(assetResponse.headers);
      headers.delete('Content-Length');
      headers.set('Vary', 'Host');

      return new Response(rewrittenHtml, {
        status: assetResponse.status,
        headers,
      });
    }

    return assetResponse;
  },
};
