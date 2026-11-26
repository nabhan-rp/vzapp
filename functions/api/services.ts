import type { PagesFunction } from '../types';

export const onRequestGet: PagesFunction = async (context) => {
  const cacheKey = 'portal:services:v2';

  if (context.env.PORTAL_KV) {
    try {
      const cached = await context.env.PORTAL_KV.get(cacheKey, 'json');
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

  if (context.env.DB) {
    try {
      const { results } = await context.env.DB.prepare(
        'SELECT * FROM services ORDER BY sort_order ASC'
      ).all();

      if (results.length > 0 && context.env.PORTAL_KV) {
        await context.env.PORTAL_KV.put(cacheKey, JSON.stringify(results), {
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
};
