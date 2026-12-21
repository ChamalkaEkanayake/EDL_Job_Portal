export type SeasonalBrandPresetId =
  | 'DEFAULT'
  | 'CHRISTMAS'
  | 'AVURUDU'
  | 'VESAK'
  | 'EID'
  | 'INDEPENDENCE'
  | 'NEW_YEAR'
  | 'MONSOON';

export interface SeasonalBrandPresetDefinition {
  id: SeasonalBrandPresetId;
  name: string;
  shortDescription: string;
  defaultGreeting: string;
  badgeEmoji: string;
  accentColor: string;
  badgeBgClass: string;
  badgeTextClass: string;
  badgeBorderClass: string;
  logoDetail: string;
  chatbotDetail: string;
}

export const ALL_BRAND_PRESET_IDS: SeasonalBrandPresetId[] = [
  'DEFAULT',
  'CHRISTMAS',
  'AVURUDU',
  'VESAK',
  'EID',
  'INDEPENDENCE',
  'NEW_YEAR',
  'MONSOON',
];

export const SEASONAL_BRAND_PRESETS: Record<SeasonalBrandPresetId, SeasonalBrandPresetDefinition> = {
  DEFAULT: {
    id: 'DEFAULT',
    name: 'EDL Standard Corporate',
    shortDescription: 'Clean official CEB / EDL identity with no seasonal ornaments.',
    defaultGreeting: '',
    badgeEmoji: '⚡',
    accentColor: '#0369a1',
    badgeBgClass: 'bg-sky-50',
    badgeTextClass: 'text-sky-800',
    badgeBorderClass: 'border-sky-200',
    logoDetail: 'Standard thunderbolt emblem',
    chatbotDetail: 'Standard EDL AI Assistant',
  },
  CHRISTMAS: {
    id: 'CHRISTMAS',
    name: 'Christmas Edition',
    shortDescription: 'Festive Santa hats on the EDL emblem and AI Assistant mascot.',
    defaultGreeting: "Season's Greetings",
    badgeEmoji: '🎅',
    accentColor: '#dc2626',
    badgeBgClass: 'bg-rose-50',
    badgeTextClass: 'text-rose-700',
    badgeBorderClass: 'border-rose-200',
    logoDetail: 'Santa hat on EDL orb',
    chatbotDetail: 'Santa hat on AI robot',
  },
  AVURUDU: {
    id: 'AVURUDU',
    name: 'Sinhala & Tamil New Year',
    shortDescription: 'Traditional glowing oil lamp (Pahana) & golden aura beside the brand.',
    defaultGreeting: 'Suba Aluth Avuruddak',
    badgeEmoji: '🪔',
    accentColor: '#d97706',
    badgeBgClass: 'bg-amber-50',
    badgeTextClass: 'text-amber-800',
    badgeBorderClass: 'border-amber-200',
    logoDetail: 'Glowing clay oil lamp on logo',
    chatbotDetail: 'Oil lamp crest & warm golden glow',
  },
  VESAK: {
    id: 'VESAK',
    name: 'Vesak & Poson Festival',
    shortDescription: 'Delicate glowing Vesak lantern & serene lotus accent on emblems.',
    defaultGreeting: 'Vesak Greetings',
    badgeEmoji: '🏮',
    accentColor: '#ca8a04',
    badgeBgClass: 'bg-yellow-50',
    badgeTextClass: 'text-yellow-800',
    badgeBorderClass: 'border-yellow-200',
    logoDetail: 'Traditional Vesak lantern crest',
    chatbotDetail: 'Mini glowing lantern beside robot',
  },
  EID: {
    id: 'EID',
    name: 'Ramadan / Eid Mubarak',
    shortDescription: 'Dignified golden crescent moon & star crest on portal emblems.',
    defaultGreeting: 'Eid Mubarak',
    badgeEmoji: '🌙',
    accentColor: '#059669',
    badgeBgClass: 'bg-emerald-50',
    badgeTextClass: 'text-emerald-800',
    badgeBorderClass: 'border-emerald-200',
    logoDetail: 'Golden crescent & star crest',
    chatbotDetail: 'Crescent moon badge on AI robot',
  },
  INDEPENDENCE: {
    id: 'INDEPENDENCE',
    name: 'National Independence Day',
    shortDescription: 'Official Sri Lankan national tri-tone ribbon pin for February 4.',
    defaultGreeting: 'Independence Day',
    badgeEmoji: '🇱🇰',
    accentColor: '#991b1b',
    badgeBgClass: 'bg-red-50',
    badgeTextClass: 'text-red-800',
    badgeBorderClass: 'border-red-200',
    logoDetail: 'National ribbon pin on orb',
    chatbotDetail: 'National ribbon crest on AI badge',
  },
  NEW_YEAR: {
    id: 'NEW_YEAR',
    name: 'New Year Celebration',
    shortDescription: 'Refined golden sparkle stars for the January 1 corporate welcome.',
    defaultGreeting: 'Happy New Year',
    badgeEmoji: '✨',
    accentColor: '#0284c7',
    badgeBgClass: 'bg-indigo-50',
    badgeTextClass: 'text-indigo-800',
    badgeBorderClass: 'border-indigo-200',
    logoDetail: 'Golden celebration sparkles',
    chatbotDetail: 'Festive golden crown & sparkles',
  },
  MONSOON: {
    id: 'MONSOON',
    name: 'Monsoon Season',
    shortDescription: 'Protective umbrella over the EDL emblem and AI Assistant mascot.',
    defaultGreeting: 'Monsoon Season',
    badgeEmoji: '☂️',
    accentColor: '#0284c7',
    badgeBgClass: 'bg-sky-50',
    badgeTextClass: 'text-sky-800',
    badgeBorderClass: 'border-sky-200',
    logoDetail: 'Umbrella & raindrops over EDL orb',
    chatbotDetail: 'AI robot holding an umbrella',
  },
};

export function normalizeBrandPresetId(raw?: string | null): SeasonalBrandPresetId {
  if (!raw) return 'DEFAULT';
  const cleaned = raw.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (cleaned in SEASONAL_BRAND_PRESETS) {
    return cleaned as SeasonalBrandPresetId;
  }
  return 'DEFAULT';
}
