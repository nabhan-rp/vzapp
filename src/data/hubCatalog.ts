import {
  VZ_SERVICES,
  type ServiceCategory,
  type ServiceIconName,
  type ServiceStatus,
  type VzService,
} from './services';

export type HubGroup = 'apps_utilities' | 'games_play' | 'ai_code' | 'platforms_roadmap';

export interface HubAppItem {
  id: string;
  primaryDomain: string;
  launchUrl: string;
  altDomains?: string[];
  hubGroup: HubGroup;
  category: ServiceCategory;
  status: ServiceStatus;
  iconName: ServiceIconName;
  name: { id: string; en: string };
  shortType: { id: string; en: string };
  description: { id: string; en: string };
  architectureNotes?: { id: string; en: string };
  parentLabel?: string;
  ageRestricted?: boolean;
  openInNewWindowEvenInDev?: boolean;
  featuredInApp?: boolean;
  featuredInPlay?: boolean;
  sourceService?: VzService;
}

const STANDALONE_HUB_APPS: HubAppItem[] = [
  {
    id: 'myvault',
    primaryDomain: 'myvault.app.vz.gay',
    launchUrl: 'https://myvault.app.vz.gay',
    hubGroup: 'apps_utilities',
    category: 'productivity',
    status: 'live',
    iconName: 'shield-alert',
    parentLabel: 'app.vz.gay',
    featuredInApp: true,
    name: { id: 'MyVault', en: 'MyVault' },
    shortType: {
      id: 'Brankas Catatan & Enkripsi .enc (CipherVaultPro)',
      en: 'Notes Vault & .enc File Encryption (CipherVaultPro)',
    },
    description: {
      id: 'Aplikasi penyimpanan catatan pribadi dan mesin kriptografi CipherVaultPro untuk mengenkripsi berkas .enc secara lokal maupun lintas VZ Desk.',
      en: 'Personal notes vault and CipherVaultPro cryptographic engine for local .enc file encryption across the vz.gay ecosystem.',
    },
    architectureNotes: {
      id: 'Berjalan aktif di myvault.app.vz.gay sebagai bagian dari namespace aplikasi utilitas *.app.vz.gay.',
      en: 'Live at myvault.app.vz.gay under the *.app.vz.gay utility application namespace.',
    },
  },
  {
    id: 'pdftoblade',
    primaryDomain: 'pdftoblade.app.vz.gay',
    launchUrl: 'https://pdftoblade.app.vz.gay',
    hubGroup: 'apps_utilities',
    category: 'productivity',
    status: 'live',
    iconName: 'file-text',
    parentLabel: 'app.vz.gay',
    featuredInApp: true,
    name: { id: 'PDF to Blade', en: 'PDF to Blade' },
    shortType: {
      id: 'Konverter PDF ke Template HTML & Web',
      en: 'PDF to HTML & Web Template Converter',
    },
    description: {
      id: 'Konversi dokumen PDF menjadi sintaks template HTML dan web secara cepat langsung di browser.',
      en: 'Convert PDF documents into clean HTML and web template syntax rapidly right inside the browser.',
    },
    architectureNotes: {
      id: 'Aplikasi utilitas ringan aktif di pdftoblade.app.vz.gay dengan pemrosesan langsung di browser.',
      en: 'Lightweight live utility at pdftoblade.app.vz.gay with instant browser-side processing.',
    },
  },
  {
    id: 'directqr',
    primaryDomain: 'directqr.app.vz.gay',
    launchUrl: 'https://directqr.app.vz.gay',
    hubGroup: 'apps_utilities',
    category: 'productivity',
    status: 'live',
    iconName: 'link-2',
    parentLabel: 'app.vz.gay',
    featuredInApp: true,
    name: { id: 'DirectQR', en: 'DirectQR' },
    shortType: {
      id: 'Generator QR Code Instan (PNG/SVG)',
      en: 'Instant Direct QR Generator (PNG/SVG)',
    },
    description: {
      id: 'Pembuat kode QR instan tanpa perantara pelacakan tautan, mendukung ekspor vektor SVG dan gambar PNG siap cetak.',
      en: 'Instant QR code generator with zero tracking intermediaries, supporting crisp SVG vector and PNG exports.',
    },
    architectureNotes: {
      id: 'Aktif di directqr.app.vz.gay untuk pembuatan kode QR langsung di sisi klien.',
      en: 'Live at directqr.app.vz.gay for instant client-side QR generation.',
    },
  },
  {
    id: 'inkframeflipbook',
    primaryDomain: 'inkframeflipbook.game.vz.gay',
    launchUrl: 'https://inkframeflipbook.game.vz.gay',
    altDomains: ['flipbook.semangatliterasi.orgz.top'],
    hubGroup: 'games_play',
    category: 'media_content',
    status: 'live',
    iconName: 'book-open',
    parentLabel: 'play.vz.gay',
    featuredInPlay: true,
    name: { id: 'InkFrame Flipbook', en: 'InkFrame Flipbook' },
    shortType: {
      id: 'Pengalaman Flipbook Interaktif & Literasi',
      en: 'Interactive Digital Flipbook & Literacy Game',
    },
    description: {
      id: 'Pengalaman membaca dan bermain flipbook interaktif berbasis web dengan dukungan mirror flipbook.semangatliterasi.orgz.top.',
      en: 'Interactive web-based digital flipbook and storytelling experience with a live mirror at flipbook.semangatliterasi.orgz.top.',
    },
    architectureNotes: {
      id: 'Aktif di inkframeflipbook.game.vz.gay dengan domain mirror flipbook.semangatliterasi.orgz.top.',
      en: 'Live at inkframeflipbook.game.vz.gay with mirror domain flipbook.semangatliterasi.orgz.top.',
    },
  },
  {
    id: 'lensastudio',
    primaryDomain: 'lensastudio.code.vz.gay',
    launchUrl: 'https://lensastudio.code.vz.gay',
    hubGroup: 'ai_code',
    category: 'developer_cloud',
    status: 'live',
    iconName: 'palette',
    parentLabel: 'codeplace.vz.gay',
    name: { id: 'Lensa Studio', en: 'Lensa Studio' },
    shortType: {
      id: 'Aplikasi Studio Kreatif & Showcase Template',
      en: 'Creative Studio App & Template Showcase',
    },
    description: {
      id: 'Aplikasi web kreatif dan showcase template aktif pertama di bawah payung Codeplace (*.code.vz.gay).',
      en: 'Live creative studio web application and template showcase under the Codeplace (*.code.vz.gay) ecosystem.',
    },
    architectureNotes: {
      id: 'Aktif dan dapat langsung dibuka di lensastudio.code.vz.gay.',
      en: 'Live and directly accessible at lensastudio.code.vz.gay.',
    },
  },
];

// IDs handled by standalone items or represented by the active hub view itself
const OVERRIDDEN_SERVICE_IDS = new Set(['app', 'play']);

function mapServiceToHubGroup(svc: VzService): HubGroup {
  if (svc.id === 'game' || svc.id === 'republikjomokerto') {
    return 'games_play';
  }
  if (
    svc.status === 'live' &&
    (svc.id === 'search' || svc.id === 'files' || svc.id === 'mail' || svc.id === 'links' || svc.id === 'marimenulis')
  ) {
    return 'apps_utilities';
  }
  if (
    svc.status === 'live' &&
    (svc.id === 'omnipostai' ||
      svc.id === 'lovelogicai' ||
      svc.id === 'wiyataxlms' ||
      svc.id === 'demo-jajanan')
  ) {
    return 'ai_code';
  }
  return 'platforms_roadmap';
}

function serviceToHubItem(svc: VzService): HubAppItem {
  const isGameHub = svc.id === 'game';
  return {
    id: svc.id,
    primaryDomain: svc.primaryDomain,
    launchUrl: svc.launchUrl || `https://${svc.primaryDomain}`,
    altDomains: svc.altDomains,
    hubGroup: mapServiceToHubGroup(svc),
    category: svc.category,
    status: svc.status,
    iconName: svc.iconName,
    ageRestricted: svc.ageRestricted,
    openInNewWindowEvenInDev: isGameHub,
    featuredInApp:
      svc.id === 'mail' ||
      svc.id === 'links' ||
      svc.id === 'search' ||
      svc.id === 'files' ||
      svc.id === 'omnipostai' ||
      svc.id === 'lovelogicai',
    featuredInPlay:
      svc.id === 'game' ||
      svc.id === 'republikjomokerto' ||
      svc.id === 'lovelogicai',
    name: svc.name,
    shortType: svc.shortType,
    description: svc.description,
    architectureNotes: svc.architectureNotes,
    sourceService: svc,
  };
}

export const HUB_CATALOG: HubAppItem[] = [
  ...STANDALONE_HUB_APPS,
  ...VZ_SERVICES.filter((svc) => !OVERRIDDEN_SERVICE_IDS.has(svc.id)).map(serviceToHubItem),
];

export function hubItemToServiceSpec(item: HubAppItem): VzService {
  if (item.sourceService) {
    return item.sourceService;
  }

  return {
    id: item.id,
    primaryDomain: item.primaryDomain,
    launchUrl: item.launchUrl,
    altDomains: item.altDomains,
    category: item.category,
    status: item.status,
    iconName: item.iconName,
    ageRestricted: item.ageRestricted,
    name: item.name,
    shortType: item.shortType,
    description: item.description,
    architectureNotes: item.architectureNotes,
  };
}
