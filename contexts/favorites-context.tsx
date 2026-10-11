// Favorites (Library → heart). A favorite is a strategy + the letter the child picked (A–Z) + where
// that letter sits in the word (beginning / middle / end / all) — so "Easy Onset · S · Middle" and
// "Easy Onset · B · Beginning" are two favorites. Saved on this iPad in the identity store.

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { STRATEGY_BY_KEY, StrategyKey, WordPosition } from '@/constants/strategies';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

const STORAGE_KEY = 'favoriteStrategies';

export type Favorite = { key: StrategyKey; letter: string; position: WordPosition; addedAt: number };

export const favoriteId = (f: Pick<Favorite, 'key' | 'letter' | 'position'>) => `${f.key}:${f.letter}:${f.position}`;

type FavoritesValue = {
  /** Newest first. */
  favorites: Favorite[];
  isFavorite: (f: Pick<Favorite, 'key' | 'letter' | 'position'>) => boolean;
  /** How many favorites a strategy has (any letter / position). */
  countFor: (key: StrategyKey) => number;
  toggle: (f: Pick<Favorite, 'key' | 'letter' | 'position'>) => void;
};

const FavoritesContext = createContext<FavoritesValue | null>(null);

function load(): Favorite[] {
  try {
    const raw = getIdentityValue(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as Favorite[]) : [];
    return list.filter((f) => STRATEGY_BY_KEY[f.key] && typeof f.letter === 'string');
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Favorite[]>(load);

  useEffect(() => {
    try {
      setIdentityValue(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Storage unavailable — favorites just won't persist.
    }
  }, [favorites]);

  const toggle = useCallback((f: Pick<Favorite, 'key' | 'letter' | 'position'>) => {
    const id = favoriteId(f);
    setFavorites((list) =>
      list.some((x) => favoriteId(x) === id)
        ? list.filter((x) => favoriteId(x) !== id)
        : [{ ...f, addedAt: Date.now() }, ...list]
    );
  }, []);

  const value = useMemo<FavoritesValue>(() => {
    const ids = new Set(favorites.map(favoriteId));
    return {
      favorites,
      isFavorite: (f) => ids.has(favoriteId(f)),
      countFor: (key) => favorites.filter((f) => f.key === key).length,
      toggle,
    };
  }, [favorites, toggle]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
