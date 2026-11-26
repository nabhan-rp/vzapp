import type { PagesFunction } from './types';

export const onRequestGet: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  const rawHost = context.request.headers.get('x-forwarded-host') || url.hostname;
  const cleanHost = rawHost.toLowerCase().split(':')[0];
  const appDomain = (context.env.APP_DOMAIN || 'app.vz.gay').toLowerCase();
  const playDomain = (context.env.PLAY_DOMAIN || 'play.vz.gay').toLowerCase();

  if (cleanHost === appDomain || cleanHost === playDomain) {
    return Response.redirect(`https://${playDomain}/`, 302);
  }

  return context.next();
};
