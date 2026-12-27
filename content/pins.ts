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

/** How rare/hard a pin is — drives the colored background tile behind each badge. */
export type PinRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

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
  /** Rarity tier → background color behind the badge. */
  rarity: PinRarity;
  /** Kid-friendly "how to earn it" line, shown in the pin detail. */
  hint: string;
  /** Numeric progress toward earning, when the pin has a countable goal. */
  progress?: { current: number; target: number };
};

// The 96 illustrated badges we have art for. Keys without an entry fall back to a glyph/Fin.
// (Metro requires static literal require() paths, so each is listed explicitly.)
const IMG: Record<string, ImageSourcePropType> = {
  athlete: require('@/assets/images/pins/athlete.png'),
  astronaut: require('@/assets/images/pins/astronaut.png'),
  superstar: require('@/assets/images/pins/superstar.png'),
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

// Rarity per pin — everything not listed is 'common'. Rarer pins get a fancier background tile.
const MYTHIC = new Set(['brave-voice']);
const LEGENDARY = new Set(['streak100', 'stars1000', 'stars2500', 'stars5000', 'games200', 'game-champion', 'words1000', 'superstar']);
const EPIC = new Set([
  'streak60', 'stars500', 'stars750', 'games100', 'games150', 'words500', 'all-games', 'smooth-talker', 'perfect10',
  'scientist', 'athlete', 'astronaut',
  'pro-easyOnset-gold', 'pro-stretchy-gold', 'pro-slow-gold', 'pro-light-gold', 'pro-cancel-gold',
]);
const RARE = new Set([
  'streak14', 'streak30', 'stars100', 'stars250', 'games50', 'games75', 'words100', 'words250', 'marathon',
  'weekend-warrior', 'comeback', 'early-bird', 'night-owl', 'rainbow', 'ice-master', 'holiday', 'new-year', 'birthday', 'explorer',
  'sweep-master', 'bingo-win', 'memory-master', 'puzzle-pro', 'maze-master', 'race-winner', 'big-catch', 'strike', 'bullseye', 'card-shark',
  'sound-th', 'sound-sh', 'sound-ch', 'sound-k', 'sound-g', 'sound-f', 'sound-blends',
  'pro-easyOnset-silver', 'pro-stretchy-silver', 'pro-slow-silver', 'pro-light-silver', 'pro-cancel-silver',
]);
function rarityFor(key: string): PinRarity {
  if (MYTHIC.has(key)) return 'mythic';
  if (LEGENDARY.has(key)) return 'legendary';
  if (EPIC.has(key)) return 'epic';
  if (RARE.has(key)) return 'rare';
  return 'common';
}

/** The full pin catalog with earned state resolved from the player's progress. Order = display
 *  order; "Recent Achievements" shows the most recently-earned slice of the earned ones. */
export function getPins(p: PinInputs): PinView[] {
  const attempts = p.attemptsTotal ?? 0;
  const distinctGames = p.distinctGames ?? 0;
  const perfect = p.perfectGames ?? 0;
  const days = p.daysPracticed ?? 0;
  const att = (s: Strategy) => p.masteryByStrategy[s]?.attempts ?? 0;
  const anyGold = STRATEGIES.some((s) => p.masteryByStrategy[s.key]?.tier === 'gold');
  const allGold = STRATEGIES.every((s) => p.masteryByStrategy[s.key]?.tier === 'gold');

  type Def = {
    key: string; label: string; color: CandyKey; hint: string;
    cur?: number; tgt?: number; earned?: boolean; fin?: boolean; icon?: IconName;
  };
  const SOON = 'A special surprise pin — coming soon!';
  const medalDef = (key: string, label: string, color: CandyKey, s: Strategy, sLabel: string, t: MasteryTier): Def => ({
    key, label, color, hint: `Practice ${sLabel} ${MEDAL_ATTEMPTS[t]} times.`, cur: att(s), tgt: MEDAL_ATTEMPTS[t],
  });

  const defs: Def[] = [
    // First-time milestones
    { key: 'first', label: 'First Word', color: 'teal', hint: 'Say your very first word with Fin.', earned: p.totalXP > 0 },
    { key: 'first-game', label: 'Game On', color: 'blue', hint: 'Finish your first game.', cur: p.gamesPlayed, tgt: 1 },
    { key: 'welcome', label: 'Welcome Aboard', color: 'teal', hint: 'Start your BraveVoice journey.', earned: p.totalXP > 0 },
    { key: 'first-star', label: 'First Star', color: 'yellow', hint: 'Earn your very first star.', cur: p.stars, tgt: 1 },
    { key: 'first-strategy', label: 'Smart Start', color: 'purple', hint: 'Try a speech strategy once.', cur: attempts, tgt: 1 },
    { key: 'say-it', label: 'Say It Loud', color: 'pink', hint: 'Use the microphone to say a word.', earned: p.totalXP > 0 },
    { key: 'first-perfect', label: 'Nailed It', color: 'green', hint: 'Get a 3-star result in a game.', cur: perfect, tgt: 1 },
    { key: 'all-set', label: 'All Set Up', color: 'blue', hint: 'Get started with BraveVoice.', earned: p.totalXP > 0 },
    { key: 'homework-hero', label: 'Homework Hero', color: 'orange', hint: 'Finish an assigned homework set.', earned: false },
    { key: 'one-week', label: 'One Week In', color: 'purple', hint: 'Practice on 7 different days.', cur: days, tgt: 7 },
    // Streaks
    { key: 'streak3', label: '3-Day Streak', color: 'orange', hint: 'Practice 3 days in a row.', cur: p.streakDays, tgt: 3 },
    { key: 'streak7', label: '7-Day Streak', color: 'pink', hint: 'Practice 7 days in a row.', cur: p.streakDays, tgt: 7 },
    { key: 'streak14', label: 'Two-Week Blaze', color: 'green', hint: 'Practice 14 days in a row.', cur: p.streakDays, tgt: 14 },
    { key: 'streak30', label: '30-Day Streak', color: 'purple', hint: 'Practice 30 days in a row.', cur: p.streakDays, tgt: 30 },
    { key: 'streak60', label: '60-Day Streak', color: 'blue', hint: 'Practice 60 days in a row.', cur: p.streakDays, tgt: 60 },
    { key: 'streak100', label: '100-Day Streak', color: 'yellow', hint: 'Practice 100 days in a row!', cur: p.streakDays, tgt: 100 },
    { key: 'weekend-warrior', label: 'Weekend Warrior', color: 'orange', hint: 'Practice on a Saturday and a Sunday.', earned: false },
    { key: 'comeback', label: 'Comeback Kid', color: 'teal', hint: 'Come back and practice after a break.', earned: false },
    { key: 'early-bird', label: 'Early Bird', color: 'yellow', hint: 'Practice early in the morning.', earned: false },
    { key: 'night-owl', label: 'Night Owl', color: 'purple', hint: 'Practice in the evening.', earned: false },
    // Stars collected
    { key: 'stars10', label: '10 Stars', color: 'yellow', hint: 'Collect 10 stars.', cur: p.stars, tgt: 10 },
    { key: 'stars25', label: '25 Stars', color: 'yellow', hint: 'Collect 25 stars.', cur: p.stars, tgt: 25 },
    { key: 'stars50', label: '50 Stars', color: 'orange', hint: 'Collect 50 stars.', cur: p.stars, tgt: 50 },
    { key: 'stars100', label: '100 Stars', color: 'yellow', hint: 'Collect 100 stars.', cur: p.stars, tgt: 100 },
    { key: 'stars250', label: '250 Stars', color: 'purple', hint: 'Collect 250 stars.', cur: p.stars, tgt: 250 },
    { key: 'stars500', label: '500 Stars', color: 'blue', hint: 'Collect 500 stars.', cur: p.stars, tgt: 500 },
    { key: 'stars750', label: '750 Stars', color: 'pink', hint: 'Collect 750 stars.', cur: p.stars, tgt: 750 },
    { key: 'stars1000', label: 'Star Collector', color: 'yellow', hint: 'Collect 1,000 stars.', cur: p.stars, tgt: 1000 },
    { key: 'stars2500', label: 'Star Master', color: 'purple', hint: 'Collect 2,500 stars.', cur: p.stars, tgt: 2500 },
    { key: 'stars5000', label: 'Star Legend', color: 'yellow', hint: 'Collect 5,000 stars!', cur: p.stars, tgt: 5000 },
    // Games played
    { key: 'games5', label: '5 Games', color: 'blue', hint: 'Play 5 games.', cur: p.gamesPlayed, tgt: 5 },
    { key: 'games15', label: '15 Games', color: 'green', hint: 'Play 15 games.', cur: p.gamesPlayed, tgt: 15 },
    { key: 'games30', label: '30 Games', color: 'purple', hint: 'Play 30 games.', cur: p.gamesPlayed, tgt: 30 },
    { key: 'games50', label: '50 Games', color: 'orange', hint: 'Play 50 games.', cur: p.gamesPlayed, tgt: 50 },
    { key: 'games75', label: '75 Games', color: 'teal', hint: 'Play 75 games.', cur: p.gamesPlayed, tgt: 75 },
    { key: 'games100', label: 'Century Club', color: 'yellow', hint: 'Play 100 games.', cur: p.gamesPlayed, tgt: 100 },
    { key: 'games150', label: 'Game Guru', color: 'pink', hint: 'Play 150 games.', cur: p.gamesPlayed, tgt: 150 },
    { key: 'games200', label: 'Game Legend', color: 'purple', hint: 'Play 200 games.', cur: p.gamesPlayed, tgt: 200 },
    { key: 'all-games', label: 'Completionist', color: 'blue', hint: 'Play 20 different games.', cur: distinctGames, tgt: 20 },
    { key: 'game-champion', label: 'Game Champion', color: 'yellow', hint: 'Play 250 games!', cur: p.gamesPlayed, tgt: 250 },
    // Words & practice
    { key: 'words10', label: 'Word Starter', color: 'teal', hint: 'Practice 10 words.', cur: attempts, tgt: 10 },
    { key: 'words50', label: 'Chatterbox', color: 'pink', hint: 'Practice 50 words.', cur: attempts, tgt: 50 },
    { key: 'words100', label: 'Wordsmith', color: 'blue', hint: 'Practice 100 words.', cur: attempts, tgt: 100 },
    { key: 'words250', label: 'Word Wizard', color: 'purple', hint: 'Practice 250 words.', cur: attempts, tgt: 250 },
    { key: 'words500', label: 'Word Hero', color: 'orange', hint: 'Practice 500 words.', cur: attempts, tgt: 500 },
    { key: 'words1000', label: 'Word Master', color: 'yellow', hint: 'Practice 1,000 words!', cur: attempts, tgt: 1000 },
    { key: 'perfect10', label: 'Perfect Ten', color: 'green', hint: 'Get 10 three-star games.', cur: perfect, tgt: 10 },
    { key: 'marathon', label: 'Marathon', color: 'teal', hint: 'Practice on 30 different days.', cur: days, tgt: 30 },
    { key: 'daily-star', label: 'Daily Star', color: 'yellow', hint: 'Earn a star today.', cur: p.stars, tgt: 1 },
    { key: 'smooth-talker', label: 'Smooth Talker', color: 'teal', hint: 'Reach Gold in any strategy.', earned: anyGold },
    // Strategy mastery (bronze -> silver -> gold)
    medalDef('pro-easyOnset-bronze', 'Easy Onset · Bronze', 'teal', 'easyOnset', 'Easy Onset', 'bronze'),
    medalDef('pro-easyOnset-silver', 'Easy Onset · Silver', 'teal', 'easyOnset', 'Easy Onset', 'silver'),
    medalDef('pro-easyOnset-gold', 'Easy Onset · Gold', 'teal', 'easyOnset', 'Easy Onset', 'gold'),
    medalDef('pro-stretchy-bronze', 'Stretchy · Bronze', 'orange', 'stretchySpeech', 'Stretchy Speech', 'bronze'),
    medalDef('pro-stretchy-silver', 'Stretchy · Silver', 'orange', 'stretchySpeech', 'Stretchy Speech', 'silver'),
    medalDef('pro-stretchy-gold', 'Stretchy · Gold', 'orange', 'stretchySpeech', 'Stretchy Speech', 'gold'),
    medalDef('pro-slow-bronze', 'Slow Speech · Bronze', 'green', 'slowSpeech', 'Slow Speech', 'bronze'),
    medalDef('pro-slow-silver', 'Slow Speech · Silver', 'green', 'slowSpeech', 'Slow Speech', 'silver'),
    medalDef('pro-slow-gold', 'Slow Speech · Gold', 'green', 'slowSpeech', 'Slow Speech', 'gold'),
    medalDef('pro-light-bronze', 'Light Contact · Bronze', 'pink', 'lightContact', 'Light Contact', 'bronze'),
    medalDef('pro-light-silver', 'Light Contact · Silver', 'pink', 'lightContact', 'Light Contact', 'silver'),
    medalDef('pro-light-gold', 'Light Contact · Gold', 'pink', 'lightContact', 'Light Contact', 'gold'),
    medalDef('pro-cancel-bronze', 'Easy Cancel · Bronze', 'purple', 'cancellation', 'Easy Cancel', 'bronze'),
    medalDef('pro-cancel-silver', 'Easy Cancel · Silver', 'purple', 'cancellation', 'Easy Cancel', 'silver'),
    medalDef('pro-cancel-gold', 'Easy Cancel · Gold', 'purple', 'cancellation', 'Easy Cancel', 'gold'),
    // Target sounds — not tracked yet
    { key: 'sound-s', label: 'Super S', color: 'blue', hint: 'Master your /s/ sound.', earned: false },
    { key: 'sound-r', label: "Rockin' R", color: 'orange', hint: 'Master your /r/ sound.', earned: false },
    { key: 'sound-l', label: 'Lovely L', color: 'pink', hint: 'Master your /l/ sound.', earned: false },
    { key: 'sound-th', label: 'Thunder TH', color: 'purple', hint: 'Master your /th/ sound.', earned: false },
    { key: 'sound-sh', label: 'Quiet SH', color: 'teal', hint: 'Master your /sh/ sound.', earned: false },
    { key: 'sound-ch', label: 'Choo-Choo CH', color: 'green', hint: 'Master your /ch/ sound.', earned: false },
    { key: 'sound-k', label: "Kickin' K", color: 'orange', hint: 'Master your /k/ sound.', earned: false },
    { key: 'sound-g', label: 'Great G', color: 'green', hint: 'Master your /g/ sound.', earned: false },
    { key: 'sound-f', label: 'Fluttering F', color: 'pink', hint: 'Master your /f/ sound.', earned: false },
    { key: 'sound-b', label: 'Bouncy B', color: 'blue', hint: 'Master your /b/ sound.', earned: false },
    { key: 'sound-p', label: "Poppin' P", color: 'yellow', hint: 'Master your /p/ sound.', earned: false },
    { key: 'sound-blends', label: 'Blend Boss', color: 'purple', hint: 'Master tricky sound blends.', earned: false },
    // Game-specific wins — not tracked yet
    { key: 'bingo-win', label: 'Bingo!', color: 'pink', hint: 'Win a game of Bingo.', earned: false },
    { key: 'memory-master', label: 'Memory Master', color: 'purple', hint: 'Win at Memory Match.', earned: false },
    { key: 'puzzle-pro', label: 'Puzzle Pro', color: 'blue', hint: 'Finish a puzzle game.', earned: false },
    { key: 'maze-master', label: 'Maze Master', color: 'green', hint: 'Solve a maze.', earned: false },
    { key: 'race-winner', label: 'Race Winner', color: 'orange', hint: 'Win a racing game.', earned: false },
    { key: 'big-catch', label: 'Big Catch', color: 'teal', hint: 'Win a fishing game.', earned: false },
    { key: 'strike', label: 'Strike!', color: 'blue', hint: 'Win at bowling.', earned: false },
    { key: 'bullseye', label: 'Bullseye', color: 'pink', hint: 'Hit the bullseye in darts.', earned: false },
    { key: 'sweep-master', label: 'Sweep Master', color: 'purple', hint: 'Clear a sweeping game.', earned: false },
    { key: 'card-shark', label: 'Card Shark', color: 'teal', hint: 'Win a card game.', earned: false },
    // Seasonal & special — not tracked yet
    { key: 'winter', label: 'Winter Wonder', color: 'blue', hint: 'Practice during winter.', earned: false },
    { key: 'ice-master', label: 'Ice Master', color: 'blue', hint: 'A frosty seasonal pin.', earned: false },
    { key: 'holiday', label: 'Holiday Cheer', color: 'green', hint: 'Practice during the holidays.', earned: false },
    { key: 'new-year', label: 'New Year Star', color: 'yellow', hint: 'Practice on New Year.', earned: false },
    { key: 'birthday', label: 'Happy Birthday', color: 'pink', hint: 'Practice on your birthday.', earned: false },
    { key: 'explorer', label: 'Explorer', color: 'blue', hint: 'A special explorer pin.', earned: false },
    { key: 'sunny-day', label: 'Sunny Day', color: 'orange', hint: 'Practice on a sunny day.', earned: false },
    { key: 'rainbow', label: 'Rainbow Voice', color: 'purple', hint: SOON, earned: false, icon: 'sparkle' },
    // Fin in costume
    { key: 'scientist', label: 'Little Scientist', color: 'green', hint: SOON, earned: false },
    { key: 'athlete', label: 'All-Star Athlete', color: 'orange', hint: SOON, earned: false, fin: true },
    { key: 'astronaut', label: 'Space Explorer', color: 'purple', hint: SOON, earned: false, fin: true },
    { key: 'superstar', label: 'Superstar', color: 'yellow', hint: 'Collect 1,000 stars.', cur: p.stars, tgt: 1000, fin: true },
    { key: 'brave-voice', label: 'Brave Voice', color: 'yellow', hint: 'Reach Gold in every strategy — the top prize!', earned: allGold },
  ];

  return defs.map((d) => {
    const hasProgress = d.cur != null && d.tgt != null;
    const earned = d.earned ?? (hasProgress ? (d.cur as number) >= (d.tgt as number) : false);
    return {
      key: d.key,
      label: d.label,
      color: d.color,
      rarity: rarityFor(d.key),
      hint: d.hint,
      earned,
      ...(hasProgress ? { progress: { current: Math.min(d.cur as number, d.tgt as number), target: d.tgt as number } } : {}),
      ...(IMG[d.key] ? { image: IMG[d.key] } : {}),
      ...(d.fin ? { fin: true } : {}),
      ...(d.icon ? { icon: d.icon } : {}),
    };
  });
}
