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
import ButterflyGarden from '@/components/games/butterfly-garden';
import ColorByNumber from '@/components/games/color-by-number';
import PictureGrid from '@/components/games/picture-grid';
import FloodFill from '@/components/games/flood-fill';
import LightsOut from '@/components/games/lights-out';
import DotToDot from '@/components/games/dot-to-dot';
import WaterSort from '@/components/games/water-sort';
import WordSearch from '@/components/games/word-search';
import BubblePop from '@/components/games/bubble-pop';
import GradientPuzzle from '@/components/games/gradient-puzzle';
import MiniSudoku from '@/components/games/mini-sudoku';
import Maze from '@/components/games/maze';
import Minesweeper from '@/components/games/minesweeper';
import SlidingPuzzle from '@/components/games/sliding-puzzle';
import type { GameInfo } from '@/constants/games';

export const PLAYABLE: Record<string, ComponentType<{ game: GameInfo }>> = {
  'tic-tac-toe': TicTacToe,
  '2048': TwentyFortyEight,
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
  'color-by-number': ColorByNumber,
  'picture-grid': PictureGrid,
  'flood-fill': FloodFill,
  'lights-out': LightsOut,
  'dot-to-dot': DotToDot,
  'water-sort': WaterSort,
  'word-search': WordSearch,
  'bubble-pop': BubblePop,
  'gradient': GradientPuzzle,
  'mini-sudoku': MiniSudoku,
  'maze': Maze,
  'gem-sweeper': Minesweeper,
  'sliding-puzzle': SlidingPuzzle,
};

export const isPlayable = (id: string) => id in PLAYABLE;
