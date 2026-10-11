// App settings (Profile → Settings), shared by Little Voices and Big Voices.
//
// Edits are staged: every settings screen writes to `draft`, and the whole app renders from the
// draft so changes preview live (flip dark mode and the app goes dark right away). A pending bar
// shows "N changes · Discard · Review"; Review → Save commits the draft to `saved` and persists it
// in the local identity store. Discard snaps the draft back to `saved`.
//
// Fin's voice mute is the one immediate setting (the onboarding speaker button): it writes saved
// and draft together.

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { setFinMuted } from '@/lib/fin-voice';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

const STORAGE_KEY = 'appSettings';
const LEGACY_FIN_MUTED_KEY = 'finVoiceMuted';

export type AccentKey = 'violet' | 'blue' | 'rose' | 'green' | 'orange';
export type TextSizeKey = 'small' | 'default' | 'large' | 'xl';
export type UiStyleKey = 'rounded' | 'soft' | 'crisp';
export type DesignKey = 'glass' | 'flat' | 'minimal' | 'neumorph' | 'skeuo' | 'brutalist' | 'handdrawn';
export type LanguageKey = 'en' | 'es' | 'zh' | 'ms' | 'ja' | 'ko' | 'hi' | 'fr';
export type WhoSeesKey = 'grownups' | 'therapist' | 'onlyme';

export type AppSettings = {
  dark: boolean;
  accent: AccentKey;
  textSize: TextSizeKey;
  uiStyle: UiStyleKey;
  /** Whole-app look: Glassmorphism, Flat, Minimalism, Neumorphism, Skeuomorphism, Brutalist, Hand-drawn. */
  design: DesignKey;
  language: LanguageKey;
  notifications: {
    push: boolean;
    practiceReminders: boolean;
    streakAlerts: boolean;
    newGames: boolean;
    finVoice: boolean;
    soundEffects: boolean;
    haptics: boolean;
  };
  privacy: {
    whoSees: WhoSeesKey;
    showStreak: boolean;
    shareWithTherapist: boolean;
    keepNoRecordings: boolean;
  };
  security: {
    grownUpLock: boolean;
    lockAfterIdle: boolean;
  };
};

export const DEFAULT_SETTINGS: AppSettings = {
  dark: false,
  accent: 'violet',
  textSize: 'default',
  uiStyle: 'rounded',
  design: 'glass',
  language: 'en',
  notifications: {
    push: true,
    practiceReminders: true,
    streakAlerts: true,
    newGames: false,
    finVoice: true,
    soundEffects: true,
    haptics: true,
  },
  privacy: { whoSees: 'grownups', showStreak: true, shareWithTherapist: true, keepNoRecordings: true },
  security: { grownUpLock: false, lockAfterIdle: false },
};

function load(): AppSettings {
  try {
    const raw = getIdentityValue(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<AppSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...s,
        notifications: { ...DEFAULT_SETTINGS.notifications, ...s.notifications },
        privacy: { ...DEFAULT_SETTINGS.privacy, ...s.privacy },
        security: { ...DEFAULT_SETTINGS.security, ...s.security },
      };
    }
    // Carry over the earlier standalone mute flag.
    const muted = getIdentityValue(LEGACY_FIN_MUTED_KEY) === '1';
    return { ...DEFAULT_SETTINGS, notifications: { ...DEFAULT_SETTINGS.notifications, finVoice: !muted } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Flat list of every leaf setting as [path, value] — used to count and describe changes. */
export function flatten(s: AppSettings): [string, unknown][] {
  const out: [string, unknown][] = [];
  const walk = (obj: Record<string, unknown>, prefix: string) => {
    for (const [k, v] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object') walk(v as Record<string, unknown>, path);
      else out.push([path, v]);
    }
  };
  walk(s as unknown as Record<string, unknown>, '');
  return out;
}

export type SettingChange = { path: string; from: unknown; to: unknown };

type SettingsValue = {
  /** What the app renders from (live preview of pending edits). */
  settings: AppSettings;
  saved: AppSettings;
  changes: SettingChange[];
  update: (patch: (draft: AppSettings) => AppSettings) => void;
  discard: () => void;
  save: () => void;
  /** Immediate (not staged) — used by the onboarding speaker button. */
  finMuted: boolean;
  setFinVoiceMuted: (muted: boolean) => void;
};

const SettingsContext = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<AppSettings>(load);
  const [draft, setDraft] = useState<AppSettings>(saved);

  useEffect(() => {
    try {
      setIdentityValue(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // Storage unavailable — settings just won't persist.
    }
  }, [saved]);

  // Fin's voice follows the live draft, so the toggle previews like everything else.
  useEffect(() => {
    setFinMuted(!draft.notifications.finVoice);
  }, [draft.notifications.finVoice]);

  const changes = useMemo<SettingChange[]>(() => {
    const before = new Map(flatten(saved));
    return flatten(draft)
      .filter(([path, v]) => before.get(path) !== v)
      .map(([path, to]) => ({ path, from: before.get(path), to }));
  }, [saved, draft]);

  const update = useCallback((patch: (d: AppSettings) => AppSettings) => setDraft((d) => patch(d)), []);
  const discard = useCallback(() => setDraft(saved), [saved]);
  const save = useCallback(() => setSaved(draft), [draft]);

  const setFinVoiceMuted = useCallback((muted: boolean) => {
    const apply = (s: AppSettings) => ({ ...s, notifications: { ...s.notifications, finVoice: !muted } });
    setSaved(apply);
    setDraft(apply);
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings: draft,
        saved,
        changes,
        update,
        discard,
        save,
        finMuted: !draft.notifications.finVoice,
        setFinVoiceMuted,
      }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
