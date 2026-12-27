// BraveVoice Pins — the achievement badges earned by practicing. Shown on the Progress screen
// (Recent Achievements), the Rewards tab, and the full collection screen (app/pins.tsx). Each pin
// renders its custom illustrated artwork (components/app/pin-badge.tsx) when earned, falling back to
// the real Fin or a vector glyph. Locked pins show a grey hexagon + lock until earned.
//
// Earn rules use only data the app actually tracks (XP, stars, streak, games played, per-strategy
// attempts/mastery). Categories the app can't measure yet (specific target sounds, per-game wins,
// seasonal/date events, a few costumes) are intentionally left `earned: false` — collectibles that
// light up once tracking for them is added.

import type { ImageSourcePropType } from 'react-native';

import type { IconName } from '@/components/app/ui';
import type { CandyKey } from '@/constants/app-theme';
import type { MasteryProgress, MasteryTier } from '@/contexts/rewards-context';
import { STRATEGIES, Strategy } from '@/contexts/strategy-context';

export type PinInputs = {
  totalXP: number;
  streakDays: number;
  stars: number;
  gamesPlayed: number;
  masteryByStrategy: Record<Strategy, MasteryProgress>;
  /** Sum of all per-strategy attempts — a stand-in for "words practiced". */
  attemptsTotal?: number;
  /** How many different games have been played at least once. */
  distinctGames?: number;
  /** Games with a 3-star best result. */
  perfectGames?: number;
  /** Distinct days practiced (dailyXP length). */
  daysPracticed?: number;
};

export type PinView = {
  key: string;
  label: string;
  color: CandyKey;
  /** A drawn vector glyph for the badge (when no image/fin). */
  icon?: IconName;
  /** Render the real vector Fin on the badge instead of a glyph. */
  fin?: boolean;
  /** Custom illustrated pin artwork (overrides icon/fin when present and earned). */
  image?: ImageSourcePropType;
  earned: boolean;
};

// The 96 illustrated badges we have art for. Keys without an entry fall back to a glyph/Fin.
// (Metro requires static literal require() paths, so each is listed explicitly.)
const IMG: Record<string, ImageSourcePropType> = {
  first: require('@/assets/images/pins/first.png'),
  'first-game': require('@/assets/images/pins/first-game.png'),
  welcome: require('@/assets/images/pins/welcome.png'),
  'first-star': require('@/assets/images/pins/first-star.png'),
  'first-strategy': require('@/assets/images/pins/first-strategy.png'),
  'say-it': require('@/assets/images/pins/say-it.png'),
  'first-perfect': require('@/assets/images/pins/first-perfect.png'),
  'all-set': require('@/assets/images/pins/all-set.png'),
  'homework-hero': require('@/assets/images/pins/homework-hero.png'),
  'one-week': require('@/assets/images/pins/one-week.png'),
  streak3: require('@/assets/images/pins/streak3.png'),
  streak7: require('@/assets/images/pins/streak7.png'),
  streak14: require('@/assets/images/pins/streak14.png'),
  streak30: require('@/assets/images/pins/streak30.png'),
  streak60: require('@/assets/images/pins/streak60.png'),
  streak100: require('@/assets/images/pins/streak100.png'),
  'weekend-warrior': require('@/assets/images/pins/weekend-warrior.png'),
  comeback: require('@/assets/images/pins/comeback.png'),
  'early-bird': require('@/assets/images/pins/early-bird.png'),
  'night-owl': require('@/assets/images/pins/night-owl.png'),
  stars10: require('@/assets/images/pins/stars10.png'),
  stars25: require('@/assets/images/pins/stars25.png'),
  stars50: require('@/assets/images/pins/stars50.png'),
  stars100: require('@/assets/images/pins/stars100.png'),
  stars250: require('@/assets/images/pins/stars250.png'),
  stars500: require('@/assets/images/pins/stars500.png'),
  stars750: require('@/assets/images/pins/stars750.png'),
  stars1000: require('@/assets/images/pins/stars1000.png'),
  stars2500: require('@/assets/images/pins/stars2500.png'),
  stars5000: require('@/assets/images/pins/stars5000.png'),
  games5: require('@/assets/images/pins/games5.png'),
  games15: require('@/assets/images/pins/games15.png'),
  games30: require('@/assets/images/pins/games30.png'),
  games50: require('@/assets/images/pins/games50.png'),
  games75: require('@/assets/images/pins/games75.png'),
  games100: require('@/assets/images/pins/games100.png'),
  games150: require('@/assets/images/pins/games150.png'),
  games200: require('@/assets/images/pins/games200.png'),
  'all-games': require('@/assets/images/pins/all-games.png'),
  'game-champion': require('@/assets/images/pins/game-champion.png'),
  words10: require('@/assets/images/pins/words10.png'),
  words50: require('@/assets/images/pins/words50.png'),
  words100: require('@/assets/images/pins/words100.png'),
  words250: require('@/assets/images/pins/words250.png'),
  words500: require('@/assets/images/pins/words500.png'),
  words1000: require('@/assets/images/pins/words1000.png'),
  perfect10: require('@/assets/images/pins/perfect10.png'),
  marathon: require('@/assets/images/pins/marathon.png'),
  'daily-star': require('@/assets/images/pins/daily-star.png'),
  'smooth-talker': require('@/assets/images/pins/smooth-talker.png'),
  'pro-easyOnset-bronze': require('@/assets/images/pins/pro-easyOnset-bronze.png'),
  'pro-easyOnset-silver': require('@/assets/images/pins/pro-easyOnset-silver.png'),
  'pro-easyOnset-gold': require('@/assets/images/pins/pro-easyOnset-gold.png'),
  'pro-stretchy-bronze': require('@/assets/images/pins/pro-stretchy-bronze.png'),
  'pro-stretchy-silver': require('@/assets/images/pins/pro-stretchy-silver.png'),
  'pro-stretchy-gold': require('@/assets/images/pins/pro-stretchy-gold.png'),
  'pro-slow-bronze': require('@/assets/images/pins/pro-slow-bronze.png'),
  'pro-slow-silver': require('@/assets/images/pins/pro-slow-silver.png'),
  'pro-slow-gold': require('@/assets/images/pins/pro-slow-gold.png'),
  'pro-light-bronze': require('@/assets/images/pins/pro-light-bronze.png'),
  'pro-light-silver': require('@/assets/images/pins/pro-light-silver.png'),
  'pro-light-gold': require('@/assets/images/pins/pro-light-gold.png'),
  'pro-cancel-bronze': require('@/assets/images/pins/pro-cancel-bronze.png'),
  'pro-cancel-silver': require('@/assets/images/pins/pro-cancel-silver.png'),
  'pro-cancel-gold': require('@/assets/images/pins/pro-cancel-gold.png'),
  'sound-s': require('@/assets/images/pins/sound-s.png'),
  'sound-r': require('@/assets/images/pins/sound-r.png'),
  'sound-l': require('@/assets/images/pins/sound-l.png'),
  'sound-th': require('@/assets/images/pins/sound-th.png'),
  'sound-sh': require('@/assets/images/pins/sound-sh.png'),
  'sound-ch': require('@/assets/images/pins/sound-ch.png'),
  'sound-k': require('@/assets/images/pins/sound-k.png'),
  'sound-g': require('@/assets/images/pins/sound-g.png'),
  'sound-f': require('@/assets/images/pins/sound-f.png'),
  'sound-b': require('@/assets/images/pins/sound-b.png'),
  'sound-p': require('@/assets/images/pins/sound-p.png'),
  'sound-blends': require('@/assets/images/pins/sound-blends.png'),
  'bingo-win': require('@/assets/images/pins/bingo-win.png'),
  'memory-master': require('@/assets/images/pins/memory-master.png'),
  'puzzle-pro': require('@/assets/images/pins/puzzle-pro.png'),
  'maze-master': require('@/assets/images/pins/maze-master.png'),
  'race-winner': require('@/assets/images/pins/race-winner.png'),
  'big-catch': require('@/assets/images/pins/big-catch.png'),
  strike: require('@/assets/images/pins/strike.png'),
  bullseye: require('@/assets/images/pins/bullseye.png'),
  'sweep-master': require('@/assets/images/pins/sweep-master.png'),
  'card-shark': require('@/assets/images/pins/card-shark.png'),
  winter: require('@/assets/images/pins/winter.png'),
  'ice-master': require('@/assets/images/pins/ice-master.png'),
  holiday: require('@/assets/images/pins/holiday.png'),
  'new-year': require('@/assets/images/pins/new-year.png'),
  birthday: require('@/assets/images/pins/birthday.png'),
  explorer: require('@/assets/images/pins/explorer.png'),
  'sunny-day': require('@/assets/images/pins/sunny-day.png'),
  scientist: require('@/assets/images/pins/scientist.png'),
  'brave-voice': require('@/assets/images/pins/brave-voice.png'),
};

/** Attempts needed to earn each medal tier for a strategy (silver/gold match the mastery model). */
const MEDAL_ATTEMPTS: Record<MasteryTier, number> = { bronze: 10, silver: 25, gold: 75 };

/** The full pin catalog with earned state resolved from the player's progress. Order = display
 *  order; "Recent Achievements" shows the most recently-earned slice of the earned ones. */
export function getPins(p: PinInputs): PinView[] {
  const attempts = p.attemptsTotal ?? 0;
  const distinctGames = p.distinctGames ?? 0;
  const perfect = p.perfectGames ?? 0;
  const days = p.daysPracticed ?? 0;
  const att = (s: Strategy) => p.masteryByStrategy[s]?.attempts ?? 0;
  const medal = (s: Strategy, t: MasteryTier) => att(s) >= MEDAL_ATTEMPTS[t];
  const anyGold = STRATEGIES.some((s) => p.masteryByStrategy[s.key]?.tier === 'gold');
  const allGold = STRATEGIES.every((s) => p.masteryByStrategy[s.key]?.tier === 'gold');

  type Row = [key: string, label: string, color: CandyKey, earned: boolean, extra?: Partial<PinView>];
  const rows: Row[] = [
    // First-time milestones
    ['first', 'First Word', 'teal', p.totalXP > 0],
    ['first-game', 'Game On', 'blue', p.gamesPlayed >= 1],
    ['welcome', 'Welcome Aboard', 'teal', p.totalXP > 0],
    ['first-star', 'First Star', 'yellow', p.stars >= 1],
    ['first-strategy', 'Smart Start', 'purple', attempts >= 1],
    ['say-it', 'Say It Loud', 'pink', p.totalXP > 0],
    ['first-perfect', 'Nailed It', 'green', perfect >= 1],
    ['all-set', 'All Set Up', 'blue', p.totalXP > 0],
    ['homework-hero', 'Homework Hero', 'orange', false],
    ['one-week', 'One Week In', 'purple', days >= 7],
    // Streaks
    ['streak3', '3-Day Streak', 'orange', p.streakDays >= 3],
    ['streak7', '7-Day Streak', 'pink', p.streakDays >= 7],
    ['streak14', 'Two-Week Blaze', 'green', p.streakDays >= 14],
    ['streak30', '30-Day Streak', 'purple', p.streakDays >= 30],
    ['streak60', '60-Day Streak', 'blue', p.streakDays >= 60],
    ['streak100', '100-Day Streak', 'yellow', p.streakDays >= 100],
    ['weekend-warrior', 'Weekend Warrior', 'orange', false],
    ['comeback', 'Comeback Kid', 'teal', false],
    ['early-bird', 'Early Bird', 'yellow', false],
    ['night-owl', 'Night Owl', 'purple', false],
    // Stars collected
    ['stars10', '10 Stars', 'yellow', p.stars >= 10],
    ['stars25', '25 Stars', 'yellow', p.stars >= 25],
    ['stars50', '50 Stars', 'orange', p.stars >= 50],
    ['stars100', '100 Stars', 'yellow', p.stars >= 100],
    ['stars250', '250 Stars', 'purple', p.stars >= 250],
    ['stars500', '500 Stars', 'blue', p.stars >= 500],
    ['stars750', '750 Stars', 'pink', p.stars >= 750],
    ['stars1000', 'Star Collector', 'yellow', p.stars >= 1000],
    ['stars2500', 'Star Master', 'purple', p.stars >= 2500],
    ['stars5000', 'Star Legend', 'yellow', p.stars >= 5000],
    // Games played
    ['games5', '5 Games', 'blue', p.gamesPlayed >= 5],
    ['games15', '15 Games', 'green', p.gamesPlayed >= 15],
    ['games30', '30 Games', 'purple', p.gamesPlayed >= 30],
    ['games50', '50 Games', 'orange', p.gamesPlayed >= 50],
    ['games75', '75 Games', 'teal', p.gamesPlayed >= 75],
    ['games100', 'Century Club', 'yellow', p.gamesPlayed >= 100],
    ['games150', 'Game Guru', 'pink', p.gamesPlayed >= 150],
    ['games200', 'Game Legend', 'purple', p.gamesPlayed >= 200],
    ['all-games', 'Completionist', 'blue', distinctGames >= 20],
    ['game-champion', 'Game Champion', 'yellow', p.gamesPlayed >= 250],
    // Words & practice
    ['words10', 'Word Starter', 'teal', attempts >= 10],
    ['words50', 'Chatterbox', 'pink', attempts >= 50],
    ['words100', 'Wordsmith', 'blue', attempts >= 100],
    ['words250', 'Word Wizard', 'purple', attempts >= 250],
    ['words500', 'Word Hero', 'orange', attempts >= 500],
    ['words1000', 'Word Master', 'yellow', attempts >= 1000],
    ['perfect10', 'Perfect Ten', 'green', perfect >= 10],
    ['marathon', 'Marathon', 'teal', days >= 30],
    ['daily-star', 'Daily Star', 'yellow', p.stars >= 1],
    ['smooth-talker', 'Smooth Talker', 'teal', anyGold],
    // Strategy mastery (bronze -> silver -> gold)
    ['pro-easyOnset-bronze', 'Easy Onset · Bronze', 'teal', medal('easyOnset', 'bronze')],
    ['pro-easyOnset-silver', 'Easy Onset · Silver', 'teal', medal('easyOnset', 'silver')],
    ['pro-easyOnset-gold', 'Easy Onset · Gold', 'teal', medal('easyOnset', 'gold')],
    ['pro-stretchy-bronze', 'Stretchy · Bronze', 'orange', medal('stretchySpeech', 'bronze')],
    ['pro-stretchy-silver', 'Stretchy · Silver', 'orange', medal('stretchySpeech', 'silver')],
    ['pro-stretchy-gold', 'Stretchy · Gold', 'orange', medal('stretchySpeech', 'gold')],
    ['pro-slow-bronze', 'Slow Speech · Bronze', 'green', medal('slowSpeech', 'bronze')],
    ['pro-slow-silver', 'Slow Speech · Silver', 'green', medal('slowSpeech', 'silver')],
    ['pro-slow-gold', 'Slow Speech · Gold', 'green', medal('slowSpeech', 'gold')],
    ['pro-light-bronze', 'Light Contact · Bronze', 'pink', medal('lightContact', 'bronze')],
    ['pro-light-silver', 'Light Contact · Silver', 'pink', medal('lightContact', 'silver')],
    ['pro-light-gold', 'Light Contact · Gold', 'pink', medal('lightContact', 'gold')],
    ['pro-cancel-bronze', 'Easy Cancel · Bronze', 'purple', medal('cancellation', 'bronze')],
    ['pro-cancel-silver', 'Easy Cancel · Silver', 'purple', medal('cancellation', 'silver')],
    ['pro-cancel-gold', 'Easy Cancel · Gold', 'purple', medal('cancellation', 'gold')],
    // Target sounds — not tracked yet
    ['sound-s', 'Super S', 'blue', false],
    ['sound-r', "Rockin' R", 'orange', false],
    ['sound-l', 'Lovely L', 'pink', false],
    ['sound-th', 'Thunder TH', 'purple', false],
    ['sound-sh', 'Quiet SH', 'teal', false],
    ['sound-ch', 'Choo-Choo CH', 'green', false],
    ['sound-k', "Kickin' K", 'orange', false],
    ['sound-g', 'Great G', 'green', false],
    ['sound-f', 'Fluttering F', 'pink', false],
    ['sound-b', 'Bouncy B', 'blue', false],
    ['sound-p', "Poppin' P", 'yellow', false],
    ['sound-blends', 'Blend Boss', 'purple', false],
    // Game-specific wins — not tracked yet
    ['bingo-win', 'Bingo!', 'pink', false],
    ['memory-master', 'Memory Master', 'purple', false],
    ['puzzle-pro', 'Puzzle Pro', 'blue', false],
    ['maze-master', 'Maze Master', 'green', false],
    ['race-winner', 'Race Winner', 'orange', false],
    ['big-catch', 'Big Catch', 'teal', false],
    ['strike', 'Strike!', 'blue', false],
    ['bullseye', 'Bullseye', 'pink', false],
    ['sweep-master', 'Sweep Master', 'purple', false],
    ['card-shark', 'Card Shark', 'teal', false],
    // Seasonal & special — not tracked yet
    ['winter', 'Winter Wonder', 'blue', false],
    ['ice-master', 'Ice Master', 'blue', false],
    ['holiday', 'Holiday Cheer', 'green', false],
    ['new-year', 'New Year Star', 'yellow', false],
    ['birthday', 'Happy Birthday', 'pink', false],
    ['explorer', 'Explorer', 'blue', false],
    ['sunny-day', 'Sunny Day', 'orange', false],
    ['rainbow', 'Rainbow Voice', 'purple', false, { icon: 'sparkle' }],
    // Fin in costume
    ['scientist', 'Little Scientist', 'green', false],
    ['athlete', 'All-Star Athlete', 'orange', false, { fin: true }],
    ['astronaut', 'Space Explorer', 'purple', false, { fin: true }],
    ['superstar', 'Superstar', 'yellow', p.stars >= 1000, { fin: true }],
    ['brave-voice', 'Brave Voice', 'yellow', allGold],
  ];

  return rows.map(([key, label, color, earned, extra]) => ({
    key,
    label,
    color,
    earned,
    ...(IMG[key] ? { image: IMG[key] } : {}),
    ...extra,
  }));
}
