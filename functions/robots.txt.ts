import type { CloudflareEnv, PagesFunction } from './types';

function resolveRequestHost(request: Request): string {
  const url = new URL(request.url);
  const rawHost = request.headers.get('x-forwarded-host') || url.hostname;
  return rawHost.toLowerCase().split(':')[0];
}

function resolveCanonicalOrigin(host: string, env: CloudflareEnv): string {
  const appDomain = env.APP_DOMAIN || 'app.vz.gay';
  const playDomain = env.PLAY_DOMAIN || 'play.vz.gay';
  if (host === playDomain || host.endsWith(`.${playDomain}`)) {
    return `https://${playDomain}`;
  }
  return `https://${appDomain}`;
}

export const onRequestGet: PagesFunction = async (context) => {
  const host = resolveRequestHost(context.request);
  const origin = resolveCanonicalOrigin(host, context.env);
  const body = `User-agent: *\nAllow: /\nDisallow: /internal/\nDisallow: /auth/\n\nSitemap: ${origin}/sitemap.xml\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      Vary: 'Host, X-Forwarded-Host',
    },
  });
};
