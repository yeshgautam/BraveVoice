// BraveVoice Pins — the achievement badges earned by practicing. Shown on the Progress screen
// (Recent Achievements) and the full collection screen (app/pins.tsx). Each pin is drawn as a
// hexagon gem (components/app/pin-badge.tsx) in our theme: either a vector glyph or the real Fin.
// `image` is reserved for the custom illustrated pin art that drops in later — when set, the badge
// renders that artwork instead of the glyph/Fin.

import type { ImageSourcePropType } from 'react-native';

import type { IconName } from '@/components/app/ui';
import type { CandyKey } from '@/constants/app-theme';
import type { MasteryProgress } from '@/contexts/rewards-context';
import { STRATEGIES, Strategy, STRATEGY_META } from '@/contexts/strategy-context';

export type PinInputs = {
  totalXP: number;
  streakDays: number;
  stars: number;
  gamesPlayed: number;
  masteryByStrategy: Record<Strategy, MasteryProgress>;
};

export type PinView = {
  key: string;
  label: string;
  color: CandyKey;
  /** A drawn vector glyph for the badge (when no image/fin). */
  icon?: IconName;
  /** Render the real vector Fin on the badge instead of a glyph. */
  fin?: boolean;
  /** Custom illustrated pin artwork (overrides icon/fin when present). */
  image?: ImageSourcePropType;
  earned: boolean;
};

const STRATEGY_PIN_ICON: Record<Strategy, IconName> = {
  easyOnset: 'sun',
  stretchySpeech: 'music',
  slowSpeech: 'timer',
  lightContact: 'heart',
  cancellation: 'sparkle',
};
const STRATEGY_PIN_COLOR: Record<Strategy, CandyKey> = {
  easyOnset: 'teal',
  stretchySpeech: 'orange',
  slowSpeech: 'green',
  lightContact: 'pink',
  cancellation: 'purple',
};

/** The full pin catalog with earned state resolved from the player's progress. Order = display
 *  order; "Recent Achievements" shows the most recently-earned slice of the earned ones. */
export function getPins(p: PinInputs): PinView[] {
  return [
    { key: 'first', label: 'First Word', color: 'teal', fin: true, earned: p.totalXP > 0 },
    { key: 'streak3', label: '3-Day Streak', color: 'orange', icon: 'flame', earned: p.streakDays >= 3 },
    { key: 'streak7', label: '7-Day Streak', color: 'pink', icon: 'flame', earned: p.streakDays >= 7 },
    { key: 'streak30', label: '30-Day Streak', color: 'purple', icon: 'calendar', earned: p.streakDays >= 30 },
    { key: 'stars25', label: '25 Stars', color: 'yellow', icon: 'star', earned: p.stars >= 25 },
    { key: 'stars100', label: '100 Stars', color: 'yellow', icon: 'star', earned: p.stars >= 100 },
    { key: 'games5', label: '5 Games', color: 'blue', icon: 'games', earned: p.gamesPlayed >= 5 },
    { key: 'games15', label: '15 Games', color: 'green', icon: 'trophy', earned: p.gamesPlayed >= 15 },
    { key: 'games30', label: '30 Games', color: 'purple', icon: 'trophy', earned: p.gamesPlayed >= 30 },
    ...STRATEGIES.map((s) => ({
      key: `pro-${s.key}`,
      label: `${STRATEGY_META[s.key].label} Pro`,
      color: STRATEGY_PIN_COLOR[s.key],
      icon: STRATEGY_PIN_ICON[s.key],
      earned: p.masteryByStrategy[s.key].tier !== 'bronze',
    })),
    {
      key: 'grandmaster',
      label: 'Brave Voice',
      color: 'yellow',
      fin: true,
      earned: STRATEGIES.every((s) => p.masteryByStrategy[s.key].tier === 'gold'),
    },
  ];
}
