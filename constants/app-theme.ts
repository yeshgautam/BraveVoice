// Main-app theme (tabs + Profile/Settings), derived from the user's settings: UI design (the whole
// look — glass, flat, minimal, neumorphic, skeuomorphic, brutalist, hand-drawn), light/dark palette,
// accent color, text size and UI style (corner rounding). Same theme for Little and Big Voices.

import { useMemo } from 'react';

import {
  AccentKey,
  DesignKey,
  LanguageKey,
  TextSizeKey,
  UiStyleKey,
  useSettings,
  WhoSeesKey,
} from '@/contexts/settings-context';

export const ACCENTS: Record<AccentKey, { name: string; color: string }> = {
  violet: { name: 'Violet', color: '#8B5CF6' },
  blue: { name: 'Blue', color: '#3B82F6' },
  rose: { name: 'Rose', color: '#EC4899' },
  green: { name: 'Green', color: '#10B981' },
  orange: { name: 'Orange', color: '#F97316' },
};

export const TEXT_SIZES: Record<TextSizeKey, { name: string; scale: number }> = {
  small: { name: 'Small', scale: 0.9 },
  default: { name: 'Default', scale: 1 },
  large: { name: 'Large', scale: 1.12 },
  xl: { name: 'Extra large', scale: 1.25 },
};

export const UI_STYLES: Record<UiStyleKey, { name: string; radius: number }> = {
  rounded: { name: 'Rounded', radius: 22 },
  soft: { name: 'Soft', radius: 14 },
  crisp: { name: 'Crisp', radius: 7 },
};

export const LANGUAGES: Record<LanguageKey, { native: string; english: string; hello: string }> = {
  en: { native: 'English', english: 'English', hello: 'Hello' },
  es: { native: 'Español', english: 'Spanish', hello: '¡Hola!' },
  zh: { native: '简体中文', english: 'Chinese, Simplified', hello: '你好' },
  ms: { native: 'Bahasa Melayu', english: 'Malay', hello: 'Halo' },
  ja: { native: '日本語', english: 'Japanese', hello: 'こんにちは' },
  ko: { native: '한국어', english: 'Korean', hello: '안녕하세요' },
  hi: { native: 'हिन्दी', english: 'Hindi', hello: 'नमस्ते' },
  fr: { native: 'Français', english: 'French', hello: 'Bonjour' },
};

export const WHO_SEES: Record<WhoSeesKey, { label: string; summary: string; blurb: string }> = {
  grownups: {
    label: 'My grown-ups',
    summary: 'Seen by my grown-ups',
    blurb: 'Your parents and your therapist can see your progress.',
  },
  therapist: {
    label: 'Therapist',
    summary: 'Seen by my therapist',
    blurb: 'Only your speech therapist can see your progress.',
  },
  onlyme: { label: 'Only me', summary: 'Only me', blurb: 'Your progress stays on this iPad, just for you.' },
};

// Glass palette: pearly background with drifting color blobs, frosted cards in between solid white
// and fully clear glass (see components/app/glass.tsx).
const LIGHT = {
  bg: '#EEF0F8',
  card: 'rgba(255,255,255,0.62)',
  cardSolid: '#FFFFFF',
  raised: 'rgba(255,255,255,0.55)',
  text: '#1C1A33',
  subtext: '#6E6B88',
  label: '#7C78A0',
  border: 'rgba(255,255,255,0.9)',
  hairline: 'rgba(28,26,51,0.08)',
  track: 'rgba(120,115,160,0.18)',
  knob: '#FFFFFF',
  blobs: ['#C4B5FD', '#99F6E4', '#FBCFE8', '#BFDBFE'],
};

const DARK = {
  bg: '#12112A',
  card: 'rgba(40,38,78,0.55)',
  cardSolid: '#22214A',
  raised: 'rgba(255,255,255,0.08)',
  text: '#F4F3FF',
  subtext: '#A6A3C8',
  label: '#9592BC',
  border: 'rgba(255,255,255,0.14)',
  hairline: 'rgba(255,255,255,0.08)',
  track: 'rgba(255,255,255,0.16)',
  knob: '#FFFFFF',
  blobs: ['#5B3FD9', '#0E7C74', '#9D2F72', '#2A4FA8'],
};

/** Kid-friendly candy colors — each section/row gets its own, as gradient pairs. */
export const CANDY = {
  purple: ['#A78BFA', '#7C5CF5'],
  teal: ['#5EEAD4', '#14B8A6'],
  pink: ['#F9A8D4', '#EC4899'],
  orange: ['#FDBA74', '#F97316'],
  blue: ['#93C5FD', '#3B82F6'],
  yellow: ['#FDE68A', '#F59E0B'],
  green: ['#86EFAC', '#22C55E'],
} as const;
export type CandyKey = keyof typeof CANDY;

type Palette = Omit<typeof LIGHT, 'blobs'> & { blobs: readonly string[] };

export const FONT = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  /** Screen titles. */
  title: 'Fredoka_700Bold',
  titleSoft: 'Fredoka_600SemiBold',
  /** Celebrations and scores. */
  fun: 'LuckiestGuy_400Regular',
} as const;
export type FontRole = keyof typeof FONT;

/** How cards and surfaces are drawn (see Glass in components/app/glass.tsx). */
export type Surface = 'glass' | 'flat' | 'minimal' | 'neumorph' | 'skeuo' | 'brutalist' | 'handdrawn';

type DesignSpec = {
  name: string;
  blurb: string;
  light: Partial<Palette>;
  dark: Partial<Palette>;
  /** Page background gradient [light, dark]. */
  bg: { light: readonly [string, string]; dark: readonly [string, string] };
  /** Drifting color blobs behind everything. */
  blobs: boolean;
  /** Fixed corner radius, or null to follow the UI style setting. */
  radius: number | null;
  /** Candy gradients on icon tiles, or a single ink color. */
  candyTiles: boolean;
  font: Partial<Record<FontRole, string>>;
};

const HAND = 'PatrickHand_400Regular';

export const DESIGNS: Record<DesignKey, DesignSpec> = {
  glass: {
    name: 'Glassmorphism',
    blurb: 'Frosted glass over floating colors',
    light: {},
    dark: {},
    bg: { light: ['#F6F4FC', '#E8EDF7'], dark: ['#16143A', '#100F26'] },
    blobs: true,
    radius: null,
    candyTiles: true,
    font: {},
  },
  flat: {
    name: 'Flat Design',
    blurb: 'Clean solid cards, bright colors',
    light: { bg: '#F2F4F9', card: '#FFFFFF', raised: '#F1F3F8', border: 'transparent' },
    dark: { bg: '#15162B', card: '#22233D', raised: '#2B2C49', border: 'transparent' },
    bg: { light: ['#F4F6FB', '#EEF1F7'], dark: ['#17182E', '#121326'] },
    blobs: false,
    radius: null,
    candyTiles: true,
    font: {},
  },
  minimal: {
    name: 'Minimalism',
    blurb: 'Quiet, simple, lots of space',
    light: {
      bg: '#FAFAFA',
      card: '#FFFFFF',
      raised: '#F4F4F4',
      text: '#111111',
      subtext: '#6B6B6B',
      label: '#8A8A8A',
      border: '#E8E8E8',
      hairline: '#EDEDED',
      track: '#E4E4E4',
    },
    dark: {
      bg: '#0B0B0B',
      card: '#151515',
      raised: '#1E1E1E',
      text: '#F5F5F5',
      subtext: '#9A9A9A',
      label: '#7A7A7A',
      border: '#262626',
      hairline: '#222222',
      track: '#2C2C2C',
    },
    bg: { light: ['#FAFAFA', '#FAFAFA'], dark: ['#0B0B0B', '#0B0B0B'] },
    blobs: false,
    radius: null,
    candyTiles: false,
    font: {
      regular: 'Inter_400Regular',
      semibold: 'Inter_500Medium',
      bold: 'Inter_600SemiBold',
      heavy: 'Inter_700Bold',
      title: 'Inter_700Bold',
      titleSoft: 'Inter_600SemiBold',
      fun: 'Inter_700Bold',
    },
  },
  neumorph: {
    name: 'Neumorphism',
    blurb: 'Soft buttons pressed out of the page',
    light: {
      bg: '#E3E7EF',
      card: '#E3E7EF',
      raised: '#D9DEE8',
      text: '#363E52',
      subtext: '#7A8296',
      label: '#8C93A6',
      border: 'transparent',
      hairline: 'rgba(54,62,82,0.08)',
      track: '#CFD5E0',
    },
    dark: {
      bg: '#24272F',
      card: '#24272F',
      raised: '#2C3039',
      text: '#E4E7EE',
      subtext: '#9298A8',
      label: '#868C9C',
      border: 'transparent',
      hairline: 'rgba(255,255,255,0.05)',
      track: '#353A45',
    },
    bg: { light: ['#E3E7EF', '#E3E7EF'], dark: ['#24272F', '#24272F'] },
    blobs: false,
    radius: null,
    candyTiles: true,
    font: {},
  },
  skeuo: {
    name: 'Skeuomorphism',
    blurb: 'Shiny, real-world buttons and metal',
    light: {
      bg: '#D5D8DF',
      card: '#ECEDF1',
      raised: '#E2E4EA',
      text: '#22252C',
      subtext: '#5E636F',
      label: '#737885',
      border: '#FFFFFF',
      hairline: 'rgba(0,0,0,0.12)',
      track: '#C3C7D0',
    },
    dark: {
      bg: '#17181C',
      card: '#2A2C33',
      raised: '#33363E',
      text: '#ECEDF1',
      subtext: '#A2A6B2',
      label: '#8E93A0',
      border: 'rgba(255,255,255,0.14)',
      hairline: 'rgba(0,0,0,0.5)',
      track: '#3A3D46',
    },
    bg: { light: ['#E2E4EA', '#C9CDD6'], dark: ['#202227', '#111215'] },
    blobs: false,
    radius: null,
    candyTiles: true,
    font: {},
  },
  brutalist: {
    name: 'Brutalist',
    blurb: 'Bold blocks, thick lines, loud type',
    light: {
      bg: '#FFF8E7',
      card: '#FFFFFF',
      raised: '#FFFFFF',
      text: '#000000',
      subtext: '#2B2B2B',
      label: '#000000',
      border: '#000000',
      hairline: '#000000',
      track: '#D9D2C0',
    },
    dark: {
      bg: '#0A0A0A',
      card: '#141414',
      raised: '#1C1C1C',
      text: '#FFFFFF',
      subtext: '#D0D0D0',
      label: '#FFFFFF',
      border: '#FFFFFF',
      hairline: '#FFFFFF',
      track: '#3A3A3A',
    },
    bg: { light: ['#FFF8E7', '#FFF8E7'], dark: ['#0A0A0A', '#0A0A0A'] },
    blobs: false,
    radius: 6,
    candyTiles: true,
    font: {
      regular: 'SpaceMono_400Regular',
      semibold: 'SpaceMono_400Regular',
      bold: 'SpaceMono_700Bold',
      heavy: 'SpaceMono_700Bold',
      title: 'SpaceGrotesk_700Bold',
      titleSoft: 'SpaceGrotesk_700Bold',
      fun: 'SpaceGrotesk_700Bold',
    },
  },
  handdrawn: {
    name: 'Hand-drawn',
    blurb: 'Doodles and sketchy lines, like a notebook',
    light: {
      bg: '#FFF9EC',
      card: '#FFFFFF',
      raised: '#FFFDF6',
      text: '#26221C',
      subtext: '#6B6255',
      label: '#6B6255',
      border: '#26221C',
      hairline: 'rgba(38,34,28,0.25)',
      track: '#E8DFCB',
    },
    dark: {
      bg: '#1E1C24',
      card: '#2A2731',
      raised: '#322F3A',
      text: '#F7F1E3',
      subtext: '#C9C0AE',
      label: '#C9C0AE',
      border: '#F7F1E3',
      hairline: 'rgba(247,241,227,0.25)',
      track: '#45414F',
    },
    bg: { light: ['#FFF9EC', '#FFF4DC'], dark: ['#1E1C24', '#1A1820'] },
    blobs: false,
    radius: null,
    candyTiles: true,
    font: {
      regular: HAND,
      semibold: HAND,
      bold: HAND,
      heavy: HAND,
      title: HAND,
      titleSoft: HAND,
      fun: HAND,
    },
  },
};

export type AppTheme = Palette & {
  design: DesignKey;
  surface: Surface;
  /** Page background gradient. */
  bgGradient: readonly [string, string];
  showBlobs: boolean;
  candyTiles: boolean;
  /** Font family per role for the current design. */
  font: Record<FontRole, string>;
  dark: boolean;
  accent: string;
  /** Accent at low opacity — icon tiles, selected fills. */
  accentSoft: string;
  radius: number;
  /** Font size helper: base size × the user's text-size scale. */
  fs: (size: number) => number;
};

function withAlpha(hex: string, alpha: number) {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

export function useAppTheme(): AppTheme {
  const { settings } = useSettings();
  return useMemo(() => {
    const spec = DESIGNS[settings.design] ?? DESIGNS.glass;
    const base: Palette = { ...(settings.dark ? DARK : LIGHT), ...(settings.dark ? spec.dark : spec.light) };
    const accent = ACCENTS[settings.accent].color;
    const scale = TEXT_SIZES[settings.textSize].scale;
    return {
      ...base,
      design: settings.design,
      surface: settings.design,
      bgGradient: settings.dark ? spec.bg.dark : spec.bg.light,
      showBlobs: spec.blobs,
      candyTiles: spec.candyTiles,
      font: { ...FONT, ...spec.font },
      dark: settings.dark,
      accent,
      accentSoft: withAlpha(accent, settings.dark ? 0.22 : 0.12),
      radius: spec.radius ?? UI_STYLES[settings.uiStyle].radius,
      fs: (size: number) => Math.round(size * scale * 10) / 10,
    };
  }, [settings.dark, settings.accent, settings.textSize, settings.uiStyle, settings.design]);
}
