export type ServiceStatus = 'live' | 'development' | 'coming_soon';

export type ServiceCategory =
  | 'web_business'
  | 'media_content'
  | 'developer_cloud'
  | 'productivity'
  | 'education'
  | 'system_community';

export type ServiceIconName =
  | 'search'
  | 'layout-grid'
  | 'globe'
  | 'pen-line'
  | 'file-up'
  | 'store'
  | 'gamepad-2'
  | 'code-2'
  | 'cloud'
  | 'webhook'
  | 'sparkles'
  | 'mail'
  | 'film'
  | 'music'
  | 'image'
  | 'credit-card'
  | 'graduation-cap'
  | 'database'
  | 'feather'
  | 'smile'
  | 'compass'
  | 'heart-handshake'
  | 'briefcase'
  | 'box'
  | 'palette'
  | 'clapperboard'
  | 'pen-tool'
  | 'clipboard-list'
  | 'file-text'
  | 'presentation'
  | 'table-2'
  | 'calculator'
  | 'trending-up'
  | 'bar-chart-3'
  | 'notebook-pen'
  | 'newspaper'
  | 'git-branch'
  | 'message-square'
  | 'users'
  | 'contact'
  | 'book-open'
  | 'library'
  | 'book-marked'
  | 'layers'
  | 'link-2'
  | 'user-circle'
  | 'wrench'
  | 'megaphone'
  | 'server'
  | 'headphones'
  | 'messages-square'
  | 'shield-alert';

export interface ServiceHighlight {
  label: {
    id: string;
    en: string;
  };
  value: {
    id: string;
    en: string;
  };
}

export interface ComplianceNotice {
  title: {
    id: string;
    en: string;
  };
  items: {
    id: string;
    en: string;
  }[];
}

export interface VzService {
  id: string;
  primaryDomain: string;
  launchUrl?: string;
  altDomains?: string[];
  category: ServiceCategory;
  status: ServiceStatus;
  iconName: ServiceIconName;
  name: {
    id: string;
    en: string;
  };
  shortType: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
  clientDomainPatterns?: string[];
  architectureNotes?: {
    id: string;
    en: string;
  };
  highlights?: ServiceHighlight[];
  complianceNotice?: ComplianceNotice;
  sponsor?: string;
}
