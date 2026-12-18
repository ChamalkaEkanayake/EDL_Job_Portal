export type ThemeId =
  | 'DEFAULT'
  | 'DARK'
  | 'CHRISTMAS'
  | 'AVURUDU'
  | 'EID'
  | 'VALENTINE'
  | 'HALLOWEEN'
  | 'NEW_YEAR'
  | 'SUMMER'
  | 'MONSOON';

export type ThemeCategory = 'Core' | 'Cultural' | 'Seasonal';

export interface ThemeCssVariables {
  '--color-primary': string;
  '--color-primary-hover': string;
  '--color-primary-soft': string;
  '--color-primary-border': string;
  '--color-secondary': string;
  '--color-accent': string;
  '--color-background': string;
  '--color-surface': string;
  '--color-surface-subtle': string;
  '--color-sidebar': string;
  '--color-navbar': string;
  '--color-text': string;
  '--color-text-muted': string;
  '--color-border': string;
  '--color-card-shadow': string;
  '--color-banner-bg': string;
  '--color-banner-text': string;
  '--color-banner-border': string;
}

export interface PortalThemeDefinition {
  id: ThemeId;
  name: string;
  shortDescription: string;
  category: ThemeCategory;
  icon: string;
  isDark: boolean;
  hasAnimation: boolean;
  hasBanner: boolean;
  bannerTitle: string;
  bannerSubtitle: string;
  previewSwatches: [string, string, string, string];
  cssVars: ThemeCssVariables;
}

export const ALL_THEME_IDS: ThemeId[] = [
  'DEFAULT',
  'DARK',
  'CHRISTMAS',
  'AVURUDU',
  'EID',
  'VALENTINE',
  'HALLOWEEN',
  'NEW_YEAR',
  'SUMMER',
  'MONSOON',
];

const LIGHT_CORPORATE_VARS: ThemeCssVariables = {
  '--color-primary': '#0284c7',
  '--color-primary-hover': '#0369a1',
  '--color-primary-soft': '#e0f2fe',
  '--color-primary-border': '#bae6fd',
  '--color-secondary': '#0f172a',
  '--color-accent': '#f59e0b',
  '--color-background': '#e5ecf4',
  '--color-surface': '#ffffff',
  '--color-surface-subtle': '#f8fafc',
  '--color-sidebar': '#f1f5f9',
  '--color-navbar': '#ffffff',
  '--color-text': '#0f172a',
  '--color-text-muted': '#64748b',
  '--color-border': '#cbd5e1',
  '--color-card-shadow': '0 2px 10px -2px rgba(15, 23, 42, 0.08)',
  '--color-banner-bg': 'linear-gradient(90deg, #0369a1, #0284c7)',
  '--color-banner-text': '#ffffff',
  '--color-banner-border': '#0284c7',
};

const DARK_PORTAL_VARS: ThemeCssVariables = {
  '--color-primary': '#0284c7',
  '--color-primary-hover': '#0ea5e9',
  '--color-primary-soft': 'rgba(14, 165, 233, 0.16)',
  '--color-primary-border': 'rgba(56, 189, 248, 0.35)',
  '--color-secondary': '#1e293b',
  '--color-accent': '#fbbf24',
  '--color-background': '#090f1d',
  '--color-surface': '#111c33',
  '--color-surface-subtle': '#0d1629',
  '--color-sidebar': '#0f192d',
  '--color-navbar': '#111c33',
  '--color-text': '#f1f5f9',
  '--color-text-muted': '#94a3b8',
  '--color-border': '#243554',
  '--color-card-shadow': '0 4px 16px -4px rgba(0, 0, 0, 0.45)',
  '--color-banner-bg': 'linear-gradient(90deg, #0f172a, #1e293b)',
  '--color-banner-text': '#f8fafc',
  '--color-banner-border': '#334155',
};

export const THEME_CONFIGS: Record<ThemeId, PortalThemeDefinition> = {
  DEFAULT: {
    id: 'DEFAULT',
    name: 'Default Theme',
    shortDescription: 'Official CEB/EDL corporate blue palette with clean surfaces and no falling overlays.',
    category: 'Core',
    icon: '⚡',
    isDark: false,
    hasAnimation: false,
    hasBanner: false,
    bannerTitle: '',
    bannerSubtitle: '',
    previewSwatches: ['#0284c7', '#f59e0b', '#e5ecf4', '#ffffff'],
    cssVars: LIGHT_CORPORATE_VARS,
  },

  DARK: {
    id: 'DARK',
    name: 'Dark Mode',
    shortDescription: 'Full dark-mode interface engineered for low-light focus and crisp readability.',
    category: 'Core',
    icon: '🌙',
    isDark: true,
    hasAnimation: false,
    hasBanner: false,
    bannerTitle: '',
    bannerSubtitle: '',
    previewSwatches: ['#38bdf8', '#f59e0b', '#090f1d', '#111c33'],
    cssVars: DARK_PORTAL_VARS,
  },

  CHRISTMAS: {
    id: 'CHRISTMAS',
    name: 'Christmas Theme',
    shortDescription: 'Preserves the clean EDL layout with falling snowflakes, bells, and festive stars.',
    category: 'Seasonal',
    icon: '🎄',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: "Season's Greetings from EDL Careers",
    bannerSubtitle: 'Wishing all candidates and staff a joyful festive season and bright new opportunities.',
    previewSwatches: ['#0284c7', '#dc2626', '#15803d', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #991b1b 0%, #15803d 100%)',
      '--color-banner-border': '#166534',
    },
  },

  AVURUDU: {
    id: 'AVURUDU',
    name: 'Sinhala & Tamil New Year Theme',
    shortDescription: 'Preserves the clean EDL layout with falling traditional Kavum and Kokis sweets.',
    category: 'Cultural',
    icon: '🪔',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Suba Aluth Avuruddak Wewa! • இனிய புத்தாண்டு நல்வாழ்த்துக்கள்!',
    bannerSubtitle: 'Celebrating the Sinhala & Tamil New Year across Electricity Distribution Lanka.',
    previewSwatches: ['#0284c7', '#d97706', '#b91c1c', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #b91c1c 0%, #d97706 60%, #ca8a04 100%)',
      '--color-banner-border': '#b45309',
    },
  },

  EID: {
    id: 'EID',
    name: 'Ramadan / Eid Theme',
    shortDescription: 'Preserves the clean EDL layout with falling crescent moons, lanterns, and golden stars.',
    category: 'Cultural',
    icon: '🌙',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Ramadan & Eid Mubarak from EDL Recruitment',
    bannerSubtitle: 'May this blessed season bring peace, prosperity, and fulfilling career paths.',
    previewSwatches: ['#0284c7', '#059669', '#eab308', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #064e3b 0%, #047857 65%, #a16207 100%)',
      '--color-banner-border': '#047857',
    },
  },

  VALENTINE: {
    id: 'VALENTINE',
    name: "Valentine's Day Theme",
    shortDescription: 'Preserves the clean EDL layout with gentle falling hearts across the portal.',
    category: 'Seasonal',
    icon: '💖',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Passionate Careers at Electricity Distribution Lanka',
    bannerSubtitle: 'Find a role you love across Sri Lanka’s national power engineering & corporate teams.',
    previewSwatches: ['#0284c7', '#e11d48', '#ec4899', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #be123c 0%, #ec4899 100%)',
      '--color-banner-border': '#be123c',
    },
  },

  HALLOWEEN: {
    id: 'HALLOWEEN',
    name: 'Halloween Theme',
    shortDescription: 'Preserves the clean EDL layout with falling pumpkins, bats, and playful ghosts.',
    category: 'Seasonal',
    icon: '🎃',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Spooktacular Opportunities at EDL Job Portal',
    bannerSubtitle: 'Don’t let your dream deadline haunt you — review open roles before closing dates!',
    previewSwatches: ['#0284c7', '#ea580c', '#7e22ce', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #581c87 0%, #c2410c 100%)',
      '--color-banner-border': '#ea580c',
    },
  },

  NEW_YEAR: {
    id: 'NEW_YEAR',
    name: 'New Year Theme',
    shortDescription: 'Preserves the clean EDL layout with falling confetti ribbons, sparkles, and stars.',
    category: 'Seasonal',
    icon: '🎆',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Happy New Year! • Build Your Future With EDL',
    bannerSubtitle: 'New year, new milestones — explore newly gazetted positions for the upcoming cycle.',
    previewSwatches: ['#0284c7', '#f59e0b', '#ec4899', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #1e3a8a 0%, #b45309 65%, #d97706 100%)',
      '--color-banner-border': '#f59e0b',
    },
  },

  SUMMER: {
    id: 'SUMMER',
    name: 'Summer Theme',
    shortDescription: 'Preserves the clean EDL layout with falling summer suns, tropical flowers, and sparkles.',
    category: 'Seasonal',
    icon: '☀️',
    isDark: false,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Bright Summer Recruitment Drive',
    bannerSubtitle: 'Energizing Sri Lanka with fresh engineering, digital, and corporate talent.',
    previewSwatches: ['#0284c7', '#f59e0b', '#06b6d4', '#ffffff'],
    cssVars: {
      ...LIGHT_CORPORATE_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #0891b2 0%, #0284c7 55%, #f59e0b 100%)',
      '--color-banner-border': '#0891b2',
    },
  },

  MONSOON: {
    id: 'MONSOON',
    name: 'Monsoon Theme',
    shortDescription: 'Automatically enables Dark Mode with falling rain and periodic lightning strikes.',
    category: 'Seasonal',
    icon: '⛈️',
    isDark: true,
    hasAnimation: true,
    hasBanner: true,
    bannerTitle: 'Monsoon Season Grid Reliability & Careers',
    bannerSubtitle: 'Storm-ready dark workspace while keeping national power operations moving.',
    previewSwatches: ['#38bdf8', '#0f172a', '#111c33', '#94a3b8'],
    cssVars: {
      ...DARK_PORTAL_VARS,
      '--color-banner-bg': 'linear-gradient(90deg, #0f172a 0%, #1e293b 60%, #0f766e 100%)',
      '--color-banner-border': '#1e3a5f',
    },
  },
};

export function normalizeThemeId(raw?: string | null): ThemeId {
  if (!raw) return 'DEFAULT';
  const upper = raw.trim().toUpperCase();
  return upper in THEME_CONFIGS ? (upper as ThemeId) : 'DEFAULT';
}

export function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const config = THEME_CONFIGS[themeId] ?? THEME_CONFIGS.DEFAULT;
  const root = document.documentElement;
  root.setAttribute('data-theme', config.id);
  root.classList.toggle('dark', config.isDark);
  for (const [key, value] of Object.entries(config.cssVars)) {
    root.style.setProperty(key, value);
  }
}
