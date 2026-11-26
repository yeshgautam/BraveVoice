// Per-game setup chosen on the 3-box screen before a game starts: how it's graded, and how many
// players. Strategy lives in strategy-context. Session-scoped (in-memory), re-chosen each time the
// child opens a game. When a game is launched from a therapist assignment, the grade mode is locked
// to "auto" (Fin checks) so the therapist's data stays objective.

import { createContext, ReactNode, useContext, useState } from 'react';

export type GradeMode = 'self' | 'auto';
export type PlayerCount = 1 | 2;

type GameSettingsValue = {
  /** 'self' = the child taps ✓/✗ after each word; 'auto' = the mic grades (right word + strategy). */
  gradeMode: GradeMode;
  setGradeMode: (m: GradeMode) => void;
  /** Locked when a therapist assigned the game — the child can't change the grade mode. */
  gradeLocked: boolean;
  setGradeLocked: (on: boolean) => void;
  players: PlayerCount;
  setPlayers: (p: PlayerCount) => void;
};

const GameSettingsContext = createContext<GameSettingsValue | null>(null);

export function GameSettingsProvider({ children }: { children: ReactNode }) {
  const [gradeMode, setGradeMode] = useState<GradeMode>('self');
  const [gradeLocked, setGradeLocked] = useState(false);
  const [players, setPlayers] = useState<PlayerCount>(1);
  return (
    <GameSettingsContext.Provider
      value={{ gradeMode, setGradeMode, gradeLocked, setGradeLocked, players, setPlayers }}>
      {children}
    </GameSettingsContext.Provider>
  );
}

export function useGameSettings() {
  const ctx = useContext(GameSettingsContext);
  if (!ctx) throw new Error('useGameSettings must be used within a GameSettingsProvider');
  return ctx;
}

/** Games that make sense as pass-and-play 2-player. Others only show 1 player. */
export const TWO_PLAYER_GAMES = new Set<string>([
  'tic-tac-toe',
  'four-in-a-line',
  'board-game',
  'connect-four',
  'animal-race',
  'quiz-show',
  'team-challenge',
  'flood-fill',
]);

export const isTwoPlayerCapable = (gameId: string) => TWO_PLAYER_GAMES.has(gameId);
