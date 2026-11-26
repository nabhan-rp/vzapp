import type { PagesFunction } from '../types';

export const onRequestGet: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  const rawHost = context.request.headers.get('x-forwarded-host') || url.hostname;
  const cleanHost = rawHost.toLowerCase().split(':')[0];
  const playDomain = (context.env.PLAY_DOMAIN || 'play.vz.gay').toLowerCase();
  const mode = cleanHost === playDomain || cleanHost.endsWith(`.${playDomain}`) ? 'play' : 'app';

  return new Response(
    JSON.stringify({
      activeMode: mode,
      domains: {
        app: context.env.APP_DOMAIN || 'app.vz.gay',
        play: context.env.PLAY_DOMAIN || 'play.vz.gay',
        games: context.env.GAME_DOMAIN || 'games.vz.gay',
        portal: 'vz.gay',
      },
    }),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        Vary: 'Host, X-Forwarded-Host',
      },
    }
  );
};
