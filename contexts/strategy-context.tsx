// App-wide active strategy + difficulty tier — read by every Big Voice game via useStrategy().
// Session-scoped (in-memory only): this app has no local persistence layer wired up yet
// (no AsyncStorage/SQLite settings table), so like the other per-session settings contexts in
// this codebase (see game-settings-context.tsx) this resets
// on app restart rather than persisting silently-wrong assumptions across sessions.

import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

export type Strategy = 'easyOnset' | 'lightContact' | 'slowSpeech' | 'stretchySpeech' | 'cancellation';
/** What the child is being asked to use: one specific strategy, or 'all' (any strategy counts). */
export type StrategyChoice = Strategy | 'all';

export type StrategyMeta = {
  key: Strategy;
  label: string;
  description: string;
  icon: string;
};

export const STRATEGIES: StrategyMeta[] = [
  { key: 'easyOnset', label: 'Easy Onset', description: 'Start words with a gentle, easy breath', icon: '🌬️' },
  { key: 'lightContact', label: 'Light Contact', description: 'Touch your lips and tongue very softly', icon: '🪶' },
  { key: 'slowSpeech', label: 'Slow Speech', description: 'Take your time with every word', icon: '🐢' },
  { key: 'stretchySpeech', label: 'Stretchy Speech', description: 'Stretch your words out long and smooth', icon: '🎈' },
  { key: 'cancellation', label: 'Cancellation', description: 'Finish the word, pause, then say it again smoothly', icon: '🔁' },
];

export const STRATEGY_META: Record<Strategy, StrategyMeta> = Object.fromEntries(STRATEGIES.map((s) => [s.key, s])) as Record<
  Strategy,
  StrategyMeta
>;

export type DifficultyTier = 'word' | 'phrase' | 'sentence' | 'connectedSpeech';

export const DIFFICULTY_TIERS: { key: DifficultyTier; label: string }[] = [
  { key: 'word', label: 'Word' },
  { key: 'phrase', label: 'Phrase' },
  { key: 'sentence', label: 'Sentence' },
  { key: 'connectedSpeech', label: 'Connected Speech' },
];

type StrategyContextValue = {
  /** The specific strategy that's selected (used when not in "all" mode). */
  activeStrategy: Strategy;
  setActiveStrategy: (strategy: Strategy) => void;
  /** "All" mode: any recognised strategy counts as correct. */
  anyStrategy: boolean;
  setAnyStrategy: (on: boolean) => void;
  /** What grading should judge against: 'all' in any-strategy mode, else the active strategy. */
  strategyChoice: StrategyChoice;
  difficultyTier: DifficultyTier;
  setDifficultyTier: (tier: DifficultyTier) => void;
  /** When the therapist assigns a strategy via homework, it's locked — the child can't change it. */
  locked: boolean;
  /** Lock to a specific assigned strategy (sets it active + exits "all" mode). */
  lockStrategy: (strategy: Strategy) => void;
  /** Release the lock (e.g. free practice, or "Child's choice" homework). */
  clearLock: () => void;
};

const StrategyContext = createContext<StrategyContextValue | null>(null);

export function StrategyProvider({ children }: { children: ReactNode }) {
  const [activeStrategy, setActiveStrategyState] = useState<Strategy>('easyOnset');
  // Default to "all" so a child can use whichever strategy they know; pick a specific one to drill it.
  const [anyStrategy, setAnyStrategyState] = useState(true);
  const [difficultyTier, setDifficultyTier] = useState<DifficultyTier>('word');
  const [locked, setLocked] = useState(false);
  const strategyChoice: StrategyChoice = anyStrategy ? 'all' : activeStrategy;

  // While locked, the child can't change the strategy — only lockStrategy/clearLock may.
  const setActiveStrategy = (s: Strategy) => {
    if (!locked) setActiveStrategyState(s);
  };
  const setAnyStrategy = (on: boolean) => {
    if (!locked) setAnyStrategyState(on);
  };
  const lockStrategy = useCallback((s: Strategy) => {
    setActiveStrategyState(s);
    setAnyStrategyState(false);
    setLocked(true);
  }, []);
  const clearLock = useCallback(() => setLocked(false), []);

  return (
    <StrategyContext.Provider
      value={{
        activeStrategy,
        setActiveStrategy,
        anyStrategy,
        setAnyStrategy,
        strategyChoice,
        difficultyTier,
        setDifficultyTier,
        locked,
        lockStrategy,
        clearLock,
      }}>
      {children}
    </StrategyContext.Provider>
  );
}

export function useStrategy() {
  const ctx = useContext(StrategyContext);
  if (!ctx) {
    throw new Error('useStrategy must be used within a StrategyProvider');
  }
  return ctx;
}
