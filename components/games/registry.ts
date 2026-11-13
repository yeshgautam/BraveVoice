// Games that are built and playable, by game id (see constants/games.ts).

import type { ComponentType } from 'react';

import Bingo from '@/components/games/bingo';
import ConnectFour from '@/components/games/connect-four';
import FeedFin from '@/components/games/feed-fin';
import MemoryMatch from '@/components/games/memory-match';
import TicTacToe from '@/components/games/tic-tac-toe';
import BuildingBlocks from '@/components/games/building-blocks';
import ShapePuzzles from '@/components/games/shape-puzzles';
import Surprise from '@/components/games/surprise';
import AnimalRace from '@/components/games/animal-race';
import BoardGame from '@/components/games/board-game';
import QuizShow from '@/components/games/quiz-show';
import QuizWheel from '@/components/games/quiz-wheel';
import TeamChallenge from '@/components/games/team-challenge';
import AnswerMatch from '@/components/games/answer-match';
import MonsterMatch from '@/components/games/monster-match';
import ScrapbookSort from '@/components/games/scrapbook-sort';
import WordSort from '@/components/games/word-sort';
import BuildAMonster from '@/components/games/build-a-monster';
import DecorateTheTree from '@/components/games/decorate-the-tree';
import DunkTheFunnyball from '@/components/games/dunk-the-funnyball';
import MonsterHatch from '@/components/games/monster-hatch';
import SweetsCreator from '@/components/games/sweets-creator';
import FlashCards from '@/components/games/flash-cards';
import MagicWord from '@/components/games/magic-word';
import SentenceScramble from '@/components/games/sentence-scramble';
import SpellingSounds from '@/components/games/spelling-sounds';
import WordScramble from '@/components/games/word-scramble';
import ColoringPage from '@/components/games/coloring-page';
import FindThePenguin from '@/components/games/find-the-penguin';
import HiddenPictures from '@/components/games/hidden-pictures';
import MysteryPictures from '@/components/games/mystery-pictures';
import PictureMaker from '@/components/games/picture-maker';
import TwentyFortyEight from '@/components/games/twenty-forty-eight';
import AuroraQuest from '@/components/games/aurora-quest';
import PenguinParade from '@/components/games/penguin-parade';
import ArcticDetective from '@/components/games/arctic-detective';
import FinsFishCafe from '@/components/games/fin-s-fish-caf';
import FinsBand from '@/components/games/fin-s-band';
import IglooIsland from '@/components/games/igloo-island';
import SnowballFortDefense from '@/components/games/snowball-fort-defense';
import PolarPostOffice from '@/components/games/polar-post-office';
import FinsIcebergEscape from '@/components/games/fin-s-iceberg-escape';
import DeepSeaDive from '@/components/games/deep-sea-dive';
import WhaleRide from '@/components/games/whale-ride';
import SnowboardSummit from '@/components/games/snowboard-summit';
import GlacierGolf from '@/components/games/glacier-golf';
import PenguinKartGrandPrix from '@/components/games/penguin-kart-grand-prix';
import ButterflyGarden from '@/components/games/butterfly-garden';
import type { GameInfo } from '@/constants/games';

export const PLAYABLE: Record<string, ComponentType<{ game: GameInfo }>> = {
  'tic-tac-toe': TicTacToe,
  '2048': TwentyFortyEight,
  'penguin-kart-grand-prix': PenguinKartGrandPrix,
  'glacier-golf': GlacierGolf,
  'snowboard-summit': SnowboardSummit,
  'whale-ride': WhaleRide,
  'deep-sea-dive': DeepSeaDive,
  'fin-s-iceberg-escape': FinsIcebergEscape,
  'polar-post-office': PolarPostOffice,
  'snowball-fort-defense': SnowballFortDefense,
  'igloo-island': IglooIsland,
  'fin-s-band': FinsBand,
  'fin-s-fish-caf': FinsFishCafe,
  'arctic-detective': ArcticDetective,
  'penguin-parade': PenguinParade,
  'aurora-quest': AuroraQuest,
  'four-in-a-line': ConnectFour,
  'memory-match': MemoryMatch,
  bingo: Bingo,
  'feed-fin': FeedFin,
  'shape-puzzles': ShapePuzzles,
  'building-blocks': BuildingBlocks,
  surprise: Surprise,
  'board-game': BoardGame,
  'animal-race': AnimalRace,
  'quiz-wheel': QuizWheel,
  'quiz-show': QuizShow,
  'team-challenge': TeamChallenge,
  'word-sort': WordSort,
  'scrapbook-sort': ScrapbookSort,
  'monster-match': MonsterMatch,
  'answer-match': AnswerMatch,
  'monster-hatch': MonsterHatch,
  'build-a-monster': BuildAMonster,
  'sweets-creator': SweetsCreator,
  'decorate-the-tree': DecorateTheTree,
  'dunk-the-funnyball': DunkTheFunnyball,
  'flash-cards': FlashCards,
  'magic-word': MagicWord,
  'spelling-sounds': SpellingSounds,
  'word-scramble': WordScramble,
  'sentence-scramble': SentenceScramble,
  'find-the-penguin': FindThePenguin,
  'hidden-pictures': HiddenPictures,
  'mystery-pictures': MysteryPictures,
  'coloring-page': ColoringPage,
  'picture-maker': PictureMaker,
  'butterfly-garden': ButterflyGarden,
};

export const isPlayable = (id: string) => id in PLAYABLE;
