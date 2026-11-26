import type { ServiceCategory, ServiceIconName, ServiceStatus, VzService } from './services';

export type HubGroup = 'app_subdomain' | 'custom_domain' | 'game_subdomain' | 'games_dashboard';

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
  clientDomainPatterns?: string[];
  parentLabel?: string;
  playOnly?: boolean;
  openInNewWindowEvenInDev?: boolean;
}

export const GAMES_DASHBOARD_URL = 'https://games.vz.gay';
export const MAIN_PORTAL_URL = 'https://vz.gay';

export const HUB_CATALOG: HubAppItem[] = [
  // *.app.vz.gay applications
  {
    id: 'myvault',
    primaryDomain: 'myvault.app.vz.gay',
    launchUrl: 'https://myvault.app.vz.gay',
    hubGroup: 'app_subdomain',
    category: 'productivity',
    status: 'live',
    iconName: 'shield-alert',
    parentLabel: '*.app.vz.gay',
    name: { id: 'MyVault', en: 'MyVault' },
    shortType: {
      id: 'Brankas Catatan & Enkripsi .enc (CipherVaultPro)',
      en: 'Notes Vault & .enc File Encryption (CipherVaultPro)',
    },
    description: {
      id: 'Aplikasi penyimpanan catatan pribadi dan mesin kriptografi CipherVaultPro untuk mengenkripsi berkas .enc secara lokal langsung di perangkat Anda.',
      en: 'Personal notes vault and CipherVaultPro cryptographic engine for local .enc file encryption right on your device.',
    },
    architectureNotes: {
      id: 'Berjalan aktif di myvault.app.vz.gay di bawah domain aplikasi *.app.vz.gay.',
      en: 'Live at myvault.app.vz.gay under the *.app.vz.gay application namespace.',
    },
  },
  {
    id: 'pdftoblade',
    primaryDomain: 'pdftoblade.app.vz.gay',
    launchUrl: 'https://pdftoblade.app.vz.gay',
    hubGroup: 'app_subdomain',
    category: 'productivity',
    status: 'live',
    iconName: 'file-text',
    parentLabel: '*.app.vz.gay',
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
    hubGroup: 'app_subdomain',
    category: 'productivity',
    status: 'live',
    iconName: 'link-2',
    parentLabel: '*.app.vz.gay',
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
      id: 'Aktif di directqr.app.vz.gay untuk pembuatan kode QR langsung di browser.',
      en: 'Live at directqr.app.vz.gay for instant in-browser QR generation.',
    },
  },

  // Selected relevant custom-domain applications
  {
    id: 'lovelogicai',
    primaryDomain: 'lovelogicai.kopi.pw',
    launchUrl: 'https://lovelogicai.kopi.pw',
    hubGroup: 'custom_domain',
    category: 'media_content',
    status: 'live',
    iconName: 'heart-handshake',
    parentLabel: 'lovelogicai.kopi.pw',
    name: { id: 'LoveLogic AI', en: 'LoveLogic AI' },
    shortType: {
      id: 'Aplikasi Web Analisis Relasi & Logika AI',
      en: 'AI Relationship & Logic Analysis Web App',
    },
    description: {
      id: 'Aplikasi web interaktif berbasis AI untuk eksplorasi perspektif komunikasi, kompatibilitas, dan penalaran logis dalam dinamika relasi.',
      en: 'Interactive AI-powered web application exploring communication dynamics, compatibility insights, and logical reasoning in relationships.',
    },
    architectureNotes: {
      id: 'Aktif dan dapat langsung diakses melalui domain kustom lovelogicai.kopi.pw.',
      en: 'Live and directly accessible via custom domain lovelogicai.kopi.pw.',
    },
  },
  {
    id: 'republikjomokerto',
    primaryDomain: 'republikjomokerto.vercel.app',
    launchUrl: 'https://republikjomokerto.vercel.app',
    hubGroup: 'custom_domain',
    category: 'media_content',
    status: 'live',
    iconName: 'smile',
    parentLabel: 'republikjomokerto.vercel.app',
    name: { id: 'Republik Jomokerto', en: 'Republik Jomokerto' },
    shortType: {
      id: 'Aplikasi Komunitas & Hiburan Interaktif',
      en: 'Interactive Community & Entertainment App',
    },
    description: {
      id: 'Aplikasi warga & komunitas hiburan Republik Jomokerto dengan Kartu Tanda Penjomok (KTP), link-in-bio, timeline teks dan gambar, chat real-time, serta peta hybrid.',
      en: 'Republik Jomokerto entertainment community app featuring digital citizen cards (KTP), link-in-bio, text/image timeline, real-time chat, and hybrid maps.',
    },
    architectureNotes: {
      id: 'Aktif dan dapat langsung diakses melalui republikjomokerto.vercel.app.',
      en: 'Live and directly accessible at republikjomokerto.vercel.app.',
    },
  },
  {
    id: 'marimenulis',
    primaryDomain: 'marimenulis.web.id',
    launchUrl: 'https://www.marimenulis.web.id/',
    hubGroup: 'custom_domain',
    category: 'education',
    status: 'live',
    iconName: 'feather',
    parentLabel: 'marimenulis.web.id',
    name: { id: 'Mari Menulis', en: 'Mari Menulis' },
    shortType: {
      id: 'Aplikasi Literasi & Kepenulisan',
      en: 'Writing & Literacy Web App',
    },
    description: {
      id: 'Aplikasi ekosistem edukasi dan literasi kepenulisan Indonesia. Sudah online pada rilis awal dan terus dikembangkan secara bertahap.',
      en: 'Indonesian writing and digital literacy web application. Live in its initial release with ongoing editorial expansion.',
    },
    architectureNotes: {
      id: 'Aktif di marimenulis.web.id (www.marimenulis.web.id).',
      en: 'Live at marimenulis.web.id (www.marimenulis.web.id).',
    },
  },

  // Play Hub only: *.game.vz.gay games & games.vz.gay dashboard
  {
    id: 'inkframeflipbook',
    primaryDomain: 'inkframeflipbook.game.vz.gay',
    launchUrl: 'https://inkframeflipbook.game.vz.gay',
    altDomains: ['flipbook.semangatliterasi.orgz.top'],
    hubGroup: 'game_subdomain',
    category: 'media_content',
    status: 'live',
    iconName: 'book-open',
    parentLabel: '*.game.vz.gay',
    playOnly: true,
    name: { id: 'InkFrame Flipbook', en: 'InkFrame Flipbook' },
    shortType: {
      id: 'Pengalaman Flipbook Interaktif & Literasi',
      en: 'Interactive Digital Flipbook & Literacy Game',
    },
    description: {
      id: 'Pengalaman membaca dan bermain flipbook interaktif berbasis web di bawah *.game.vz.gay dengan dukungan mirror flipbook.semangatliterasi.orgz.top.',
      en: 'Interactive web-based digital flipbook and storytelling experience under *.game.vz.gay with a live mirror at flipbook.semangatliterasi.orgz.top.',
    },
    architectureNotes: {
      id: 'Aktif di inkframeflipbook.game.vz.gay dengan domain mirror flipbook.semangatliterasi.orgz.top.',
      en: 'Live at inkframeflipbook.game.vz.gay with mirror domain flipbook.semangatliterasi.orgz.top.',
    },
  },
  {
    id: 'games-dashboard',
    primaryDomain: 'games.vz.gay',
    launchUrl: GAMES_DASHBOARD_URL,
    hubGroup: 'games_dashboard',
    category: 'media_content',
    status: 'development',
    iconName: 'gamepad-2',
    parentLabel: 'games.vz.gay',
    playOnly: true,
    openInNewWindowEvenInDev: true,
    clientDomainPatterns: ['games.vz.gay', '*.game.vz.gay'],
    name: { id: 'VZ Games Dashboard', en: 'VZ Games Dashboard' },
    shortType: {
      id: 'Dasbor Khusus Mini Games (Under Development)',
      en: 'Dedicated Mini-Games Dashboard (Under Development)',
    },
    description: {
      id: 'Dasbor khusus koleksi mini-games di games.vz.gay, sementara masing-masing permainan menggunakan subdomain *.game.vz.gay. Saat ini berstatus Under Development dan dapat dibuka di jendela baru.',
      en: 'Dedicated mini-games dashboard at games.vz.gay, while individual games run on *.game.vz.gay subdomains. Currently Under Development and opens in a new window.',
    },
    architectureNotes: {
      id: 'Dasbor utama game menggunakan domain games.vz.gay, sedangkan setiap judul game berada di subdomain *.game.vz.gay (seperti inkframeflipbook.game.vz.gay). Saat ini sedang dalam tahap pengembangan.',
      en: 'The main games dashboard lives at games.vz.gay while each individual title runs on *.game.vz.gay (such as inkframeflipbook.game.vz.gay). Currently Under Development.',
    },
  },
];

export function getCatalogForMode(mode: 'app' | 'play'): HubAppItem[] {
  if (mode === 'play') {
    return HUB_CATALOG;
  }
  return HUB_CATALOG.filter((item) => !item.playOnly);
}

export function hubItemToServiceSpec(item: HubAppItem): VzService {
  return {
    id: item.id,
    primaryDomain: item.primaryDomain,
    launchUrl: item.launchUrl,
    altDomains: item.altDomains,
    category: item.category,
    status: item.status,
    iconName: item.iconName,
    clientDomainPatterns: item.clientDomainPatterns,
    name: item.name,
    shortType: item.shortType,
    description: item.description,
    architectureNotes: item.architectureNotes,
  };
}
