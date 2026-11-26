import type { PagesFunction } from '../types';

export const onRequestGet: PagesFunction = async (context) => {
  if (context.env.DB) {
    try {
      const { results } = await context.env.DB.prepare(
        'SELECT id, source_host, target_url, service_id FROM redirect_rules'
      ).all();
      return new Response(JSON.stringify({ redirects: results }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      });
    } catch {
      // Fall through to default rules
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
};
