import { getCatalogForMode } from '../data/hubCatalog';
import type { Language } from '../data/i18n';
import type { HubMode } from '../hooks/useHubMode';

export interface HubSeoPayload {
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  siteName: string;
  locale: string;
  alternateLocale: string;
  ogImage: string;
  ogImageAlt: string;
  jsonLd: Record<string, unknown>;
}

export function buildHubSeoPayload(mode: HubMode, lang: Language): HubSeoPayload {
  const isPlay = mode === 'play';
  const activeDomain = isPlay ? 'play.vz.gay' : 'app.vz.gay';
  const canonicalUrl = `https://${activeDomain}/`;
  const catalog = getCatalogForMode(mode);

  // Calibrated 30-60 char titles & 120-160 char descriptions per SEO guidelines
  const title = isPlay
    ? lang === 'id'
      ? 'VZ Play — Game Interaktif & Aplikasi Web Ekosistem vz.gay'
      : 'VZ Play — Interactive Web Games & Apps on play.vz.gay'
    : lang === 'id'
      ? 'VZ App Hub — Aplikasi Web & Utilitas Ekosistem vz.gay'
      : 'VZ App Hub — Web Utilities & Custom Apps on app.vz.gay';

  const description = isPlay
    ? lang === 'id'
      ? 'Jelajahi VZ Play (play.vz.gay): mainkan game *.game.vz.gay, buka aplikasi *.app.vz.gay, serta akses gerbang menuju dasbor mini-games games.vz.gay.'
      : 'Explore VZ Play (play.vz.gay): play interactive *.game.vz.gay titles, launch *.app.vz.gay web utilities, and access the games.vz.gay dashboard.'
    : lang === 'id'
      ? 'Buka VZ App Hub (app.vz.gay): akses cepat aplikasi *.app.vz.gay seperti MyVault, PDF to Blade, DirectQR, dan aplikasi web pilihan ekosistem vz.gay.'
      : 'Launch VZ App Hub (app.vz.gay): instant access to *.app.vz.gay utilities including MyVault, PDF to Blade, DirectQR, and curated vz.gay web apps.';

  const keywords = isPlay
    ? 'play.vz.gay, VZ Play, games.vz.gay, InkFrame Flipbook, MyVault, PDF to Blade, DirectQR, LoveLogic AI, Republik Jomokerto, Mari Menulis, vz.gay'
    : 'app.vz.gay, VZ App Hub, MyVault, PDF to Blade, DirectQR, LoveLogic AI, Republik Jomokerto, Mari Menulis, vz.gay, galbay';

  const ogImage = 'https://vz.gay/og-banner.jpg';
  const ogImageAlt = isPlay
    ? 'VZ Play (play.vz.gay) — Portal aplikasi dan game interaktif ekosistem vz.gay'
    : 'VZ App Hub (app.vz.gay) — Portal aplikasi utilitas dan domain kustom ekosistem vz.gay';

  const itemListElements = catalog.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    item: {
      '@type': item.hubGroup === 'game_subdomain' ? 'VideoGame' : 'WebApplication',
      name: item.name[lang],
      url: item.launchUrl,
      applicationCategory:
        item.hubGroup === 'game_subdomain' || item.hubGroup === 'games_dashboard'
          ? 'GameApplication'
          : 'UtilitiesApplication',
      operatingSystem: 'All',
      description: item.description[lang],
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'IDR',
      },
    },
  }));

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${canonicalUrl}#website`,
        name: isPlay ? 'VZ Play' : 'VZ App Hub',
        alternateName: activeDomain,
        url: canonicalUrl,
        inLanguage: ['id-ID', 'en-US'],
        publisher: {
          '@id': 'https://vz.gay/#org',
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://search.vz.gay/search?q={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${canonicalUrl}#hub`,
        name: isPlay ? 'VZ Play' : 'VZ App Hub',
        url: canonicalUrl,
        applicationCategory: isPlay ? 'GameApplication' : 'UtilitiesApplication',
        operatingSystem: 'All',
        inLanguage: ['id-ID', 'en-US'],
        description,
        image: ogImage,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'IDR',
        },
        publisher: {
          '@id': 'https://vz.gay/#org',
        },
      },
      {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#catalog`,
        name: isPlay
          ? lang === 'id'
            ? 'Katalog Aplikasi & Game play.vz.gay'
            : 'play.vz.gay Apps & Games Catalog'
          : lang === 'id'
            ? 'Katalog Aplikasi app.vz.gay'
            : 'app.vz.gay Applications Catalog',
        numberOfItems: catalog.length,
        itemListElement: itemListElements,
      },
      {
        '@type': 'Organization',
        '@id': 'https://vz.gay/#org',
        name: 'PT Galeri Langkah Bahagia Yuwana (galbay)',
        alternateName: 'galbay',
        url: 'https://vz.gay',
        sameAs: [
          'https://vz.gay',
          'https://app.vz.gay',
          'https://play.vz.gay',
          'https://games.vz.gay',
          'https://jajanserver.com',
        ],
      },
    ],
  };

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    siteName: activeDomain,
    locale: lang === 'id' ? 'id_ID' : 'en_US',
    alternateLocale: lang === 'id' ? 'en_US' : 'id_ID',
    ogImage,
    ogImageAlt,
    jsonLd,
  };
}

function upsertMetaTag(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoToDocument(mode: HubMode, lang: Language) {
  if (typeof document === 'undefined') return;

  const seo = buildHubSeoPayload(mode, lang);
  document.title = seo.title;

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', seo.canonicalUrl);

  upsertMetaTag('name', 'description', seo.description);
  upsertMetaTag('name', 'keywords', seo.keywords);

  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', seo.siteName);
  upsertMetaTag('property', 'og:url', seo.canonicalUrl);
  upsertMetaTag('property', 'og:title', seo.title);
  upsertMetaTag('property', 'og:description', seo.description);
  upsertMetaTag('property', 'og:locale', seo.locale);
  upsertMetaTag('property', 'og:locale:alternate', seo.alternateLocale);
  upsertMetaTag('property', 'og:image', seo.ogImage);
  upsertMetaTag('property', 'og:image:alt', seo.ogImageAlt);

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', seo.title);
  upsertMetaTag('name', 'twitter:description', seo.description);
  upsertMetaTag('name', 'twitter:image', seo.ogImage);
  upsertMetaTag('name', 'twitter:image:alt', seo.ogImageAlt);

  let ldScript = document.head.querySelector<HTMLScriptElement>('script#vz-jsonld');
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'vz-jsonld';
    ldScript.type = 'application/ld+json';
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(seo.jsonLd);
}
