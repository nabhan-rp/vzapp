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

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      Vary: 'Host, X-Forwarded-Host',
    },
  });
};
