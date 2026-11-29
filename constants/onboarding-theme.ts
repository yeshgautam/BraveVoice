// Legacy palette — still imported by ~40 screens outside onboarding (games, home, profile,
// parent tools). Left untouched so the new onboarding look doesn't silently recolor the app.
export const OnboardingPalette = {
  background: '#EEF6FB',
  progressTrack: '#A8C8E0',
  progressActive: '#1A6FA8',
  speechBubble: '#D6EDF8',
  title: '#16202B',
  subtitle: '#64748B',
  button: '#1A6FA8',
  buttonDisabled: '#8FAFC4',
  buttonText: '#FFFFFF',
  cardBorder: '#CBE0EF',
  cardBorderSelected: '#1A6FA8',
  cardBackground: '#FFFFFF',
};

export const OnboardingFonts = {
  title: 'FredokaOne_400Regular',
  bodyRegular: 'Nunito_400Regular',
  bodySemiBold: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyExtraBold: 'Nunito_800ExtraBold',
};

// ─── BraveVoice onboarding design system ────────────────────────────────────────────────────
// Sampled from the iPad onboarding design export (landscape + portrait).
// Onboarding screens use only these tokens — no hex literals in screen files.

export const BV = {
  bgTop: '#F5FAFF',
  bg: '#EEF6FF',
  bgBottom: '#DCEDFF',
  primary: '#2B8BE8',
  gold: '#FFD93D',
  goldInk: '#E0A800',
  coral: '#FF6B6B',
  purple: '#C77DFF',
  success: '#06D6A0',
  successInk: '#0B4D3B',
  successDark: '#0EA47A',
  keyInk: '#8A6500',
  orange: '#FF9F1C',
  text: '#1A2A3A',
  body: '#4B5B6B',
  subtext: '#6B7C8F',
  muted: '#8092A6',
  placeholder: '#9AABBD',
  border: '#BFD9F7',
  white: '#FFFFFF',
  field: '#F4FAFF',
  fieldActive: '#EEF6FF',
  ring: '#D1E4FB',
  ringInner: '#ECF4FD',
  finCircle: '#DBEAFB',
  softCircle: 'rgba(255,255,255,0.55)',
  noteFill: '#EDFAF4',
  noteInk: '#2F7A63',
  chipBlue: '#EEF6FF',
  chipGold: '#FFF6DC',
  chipGreen: '#E4FBF3',
  shadow: '#2B8BE8',
  failFill: '#FFF1F1',
  successFill: '#F2FDF9',
  successSoft: '#EAF9F4',
} as const;

/** Mode preview worlds + the All Set ice-cave exit. */
export const SCENE = {
  day: ['#FFF4CC', '#E3F6FF', '#CDEBFF'] as const,
  sun: '#FFD93D',
  night: ['#1B2559', '#33296E', '#1F4A6B'] as const,
  auroraA: ['rgba(6,214,160,0)', 'rgba(6,214,160,0.55)', 'rgba(43,139,232,0.45)', 'rgba(43,139,232,0)'] as const,
  auroraB: ['rgba(199,125,255,0)', 'rgba(199,125,255,0.5)', 'rgba(6,214,160,0.35)', 'rgba(6,214,160,0)'] as const,
  iceWall: ['#E8F5FF', '#BFE0FA', '#9CCBF2'] as const,
  iceFloor: ['#F5FBFF', '#D6ECFB'] as const,
  caveGlow: ['#FFF7D6', '#FFD93D', '#FF9F1C'] as const,
  doorEdge: '#9CCBF2',
  nightInk: '#E8F0FF',
};

export const BV_BG_GRADIENT = [BV.bgTop, BV.bg, BV.bgBottom] as const;
export const BV_BLUE_GRADIENT = ['#449EF1', '#2D8CE9'] as const;
export const BV_GREEN_GRADIENT = ['#21E2AF', '#08D7A1'] as const;

export const BVType = {
  title: OnboardingFonts.title,
  body: OnboardingFonts.bodyRegular,
  bodySemiBold: OnboardingFonts.bodySemiBold,
  bodyBold: OnboardingFonts.bodyBold,
} as const;

/** Design canvas in mockup units, per orientation. All onboarding layout coordinates, sizes
 * and font sizes are measured in these units off the design export and scaled to the device
 * (1 unit ≈ 0.683pt on a 12.9–13" iPad). */
export const DESIGN_LANDSCAPE = { width: 2000, height: 1500 } as const;
export const DESIGN_PORTRAIT = { width: 1500, height: 2000 } as const;

export const MIN_AGE = 4;
export const MAX_AGE = 12;
/** Ages up to this default to Little Voices (young mode); older ages to Big Voices. */
export const LITTLE_VOICES_MAX_AGE = 7;

export const CLASS_CODE_LENGTH = 7;
/** Stub validity rule until the class-code API exists: any 7 letters/numbers. */
export const CLASS_CODE_PATTERN = /^[A-Z0-9]{7}$/;

/** Student sign-in code: 9 chars (T + teacher# + initials + 4 random), e.g. T01YGK29R. */
export const STUDENT_CODE_LENGTH = 9;

export type PickIcon = 'wind' | 'type' | 'waves' | 'gauge';
export type PickOption = { value: string; icon: PickIcon; title: string; blurb: string; accent: string };

export const FOCUS_OPTIONS: PickOption[] = [
  { value: 'stuttering', icon: 'wind', title: 'Stuttering', blurb: 'Smooth, easy talking', accent: '#2B8BE8' },
  { value: 'articulation', icon: 'type', title: 'Articulation', blurb: 'Making sounds clearly', accent: '#FF6B6B' },
  { value: 'lisping', icon: 'waves', title: 'Lisping', blurb: 'Super S and Z sounds', accent: '#C77DFF' },
  { value: 'cluttering', icon: 'gauge', title: 'Cluttering', blurb: 'Just-right talking speed', accent: '#FF9F1C' },
];

/** Ordered 9-step flow — progress dots derive from this list. Speech Focus has no mockup; it
 * reuses the designed screens' system (see components/onboarding/multi-pick). */
export const ONBOARDING_STEPS = [
  'welcome',
  'who-are-you',
  'name-age',
  'speech-focus',
  'mode-select',
  'mic-check',
  'class-code',
  'class-code-connected',
  'all-set',
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
