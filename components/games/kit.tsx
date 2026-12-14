// Shared pieces for the voice games.
//
//   useSayWord   — one "say the word" attempt on the shared recording engine. Any real attempt
//                  counts (stutters are never failures); only silence asks for another try.
//   GameStage    — full-screen layout: the game's scene fills the screen edge to edge; the top bar
//                  (back, title, progress) and Fin (in this game's outfit, with a speech bubble and
//                  the big mic) float over it.
//   MicButton    — the big mic: shows the word to say; hold it down to talk, let go when done.
//   WinOverlay   — confetti, Fin celebrating and the game's badge (saved as earned).
//
// Dev builds only: holding the mic for 1.5s+ counts as "said" even if nothing was heard (the
// simulator has no kid to talk).

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { saveSession } from '@/lib/session-sync/session-data-manager';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Image as ExpoImage } from 'expo-image';

import { Bouncy } from '@/components/app/glass';
import { ART_SCENES } from '@/components/games/art-scenes';
import { GameBadge } from '@/components/app/game-badge';
import { CircleButton, Icon, T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import { GameInfo } from '@/constants/games';
import { useGameSettings } from '@/contexts/game-settings-context';
import { STRATEGY_META, Strategy, StrategyChoice, useStrategy } from '@/contexts/strategy-context';
import { useBraveMic } from '@/hooks/use-brave-mic';
import { getFloorDb, isWordMatchAvailable, micVolume } from '@/lib/brave-mic';
import { extractAcoustics } from '@/lib/strategy-acoustics';
import type { FluencyHint } from '@/lib/brave-mic';
import { anyVerifiableStrategy, judgeAttempt, usedStrategy, type Verdict } from '@/lib/strategy-detect';
import { earnBadge } from '@/lib/game-badges';
import { finSpeak } from '@/lib/fin-voice';

const BRAND = '#1A6FA8';
const CORAL = '#E8724A';
const CHEER_LINES = ['Great job!', 'You said it!', 'Awesome!', 'Nice and brave!', 'Way to go!', 'Super!'];

export const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/* Per-game attempt tally — a real voiced attempt counts; "correct" is the settle() verdict. Reset
 * when a GameStage mounts (or on replay); read into the session record on win. */
let _attempts = 0;
let _correct = 0;
export function resetGameStats() {
  _attempts = 0;
  _correct = 0;
}
export function noteGameAttempt(correct: boolean) {
  _attempts += 1;
  if (correct) _correct += 1;
}
export function readGameStats() {
  return { attempts: _attempts, correct: _correct };
}

/* ------------------------------------------------------------------ */
/* Saying a word                                                        */
/* ------------------------------------------------------------------ */

// Little shared notes the mic shows under the button while listening: neutral encouragement after
// a quiet stretch, and bonus-only extras ("Smooth start!"). Never a correction.
type MicNote = { kind: 'encourage' | 'bonus'; text: string; at: number } | null;
let micNote: MicNote = null;
const micNoteListeners = new Set<() => void>();
function setMicNote(note: MicNote) {
  micNote = note;
  micNoteListeners.forEach((l) => l());
  if (note) setTimeout(() => micNote === note && setMicNote(null), 2600);
}
function useMicNote() {
  return useSyncExternalStore(
    (l) => {
      micNoteListeners.add(l);
      return () => micNoteListeners.delete(l);
    },
    () => micNote
  );
}

// The attempt currently held down (one mic at a time), so the button can end it on release.
let releaseHeld: (() => void) | null = null;

/** Dev only (EXPO_PUBLIC_FAKE_MIC=1): the mic never touches audio; a hold of 0.4s+ counts as said and
 *  a hold of 2s+ also counts as a smooth start — for playing games through in the simulator. */
const FAKE_MIC = __DEV__ && process.env.EXPO_PUBLIC_FAKE_MIC === '1';

/**
 * One "say the word" attempt on BraveMic, hold-to-talk: the mic listens only while the child holds
 * the button (say() on press-in, the button's release ends it). Resolves true for ANY heard
 * attempt — a sloppy or stuttered word is a brave try and counts; the match result is only a
 * bonus signal. Resolves false only if nothing was heard while the button was down.
 */
/** How the last attempt went, for games that reward more than "said it" (never a penalty). */
export type AttemptInfo = {
  /** How long the mic was held — the length of a stretch / breath. */
  heldMs: number;
  /** The engine heard a smooth, easy start. */
  smoothStart: boolean;
  /** Disfluency signals the engine heard this attempt (repetition / prolongation / block). */
  hints: FluencyHint[];
  /** On-device speech recognition matched the target word this attempt. */
  matched: boolean;
  /** The recognizer produced a transcript at all. false = it heard nothing usable (quiet/atypical
   *  voice) — a non-match then means "recognizer failed", not "wrong word", so we don't punish it. */
  transcribed: boolean;
  /** Milliseconds of real VOICED speech this attempt (the engine rejects steady noise). The gate
   *  for "did the child actually talk" — distinguishes a spoken word from a tap/clap/bang. */
  voicedMs: number;
  /** How the attempt was graded against the active strategy (see useSayWord). */
  verdict: Verdict;
};

/** Minimum real voicing (ms) that counts as a genuine attempt — a full word is 250ms+, while a
 *  tap or just the tail fragment of a word is short. Higher so a half-said word doesn't pass. */
const MIN_VOICE_MS = 220;

/* ------------------------------------------------------------------ */
/* Strategy coaching                                                    */
/* ------------------------------------------------------------------ */

// One kid-friendly cue per strategy, used when the engine heard a bumpy moment. Fin can also POSE
// the strategy: every Strategy key is a CharacterAction, so fin.set(coach.action, coach.cue) shows
// Fin modeling it. Always an invitation, never a correction.
const STRATEGY_CUES: Record<Strategy, string> = {
  easyOnset: 'Try a gentle breath first… haaa, then the word!',
  lightContact: 'Soft lips, light touch — like a feather!',
  slowSpeech: 'Nice and slow, like a turtle. No rush!',
  stretchySpeech: 'Streeeetch it out, long and smooth!',
  cancellation: 'Pause… take a breath… then once more, smooth!',
};

/** The active strategy as a coaching kit: Fin's pose, a cue line, icon and label. In 'all' mode the
 *  child may use any strategy, so the coach is a gentle catch-all. */
export function useStrategyCoach() {
  const { activeStrategy, anyStrategy } = useStrategy();
  if (anyStrategy) {
    return {
      strategy: 'all' as StrategyChoice,
      action: 'proud' as CharacterAction,
      cue: 'Use any strategy you know — easy onset, stretchy, slow…',
      icon: '✨',
      label: 'Any strategy',
    };
  }
  const meta = STRATEGY_META[activeStrategy];
  return {
    strategy: activeStrategy as StrategyChoice,
    /** Fin pose that models this strategy (every Strategy key is a CharacterAction). */
    action: activeStrategy as CharacterAction,
    cue: STRATEGY_CUES[activeStrategy],
    icon: meta.icon,
    label: meta.label,
  };
}

export function useSayWord() {
  const coach = useStrategyCoach();
  const { gradeMode } = useGameSettings();
  const gradeModeRef = useRef(gradeMode);
  gradeModeRef.current = gradeMode;
  const coachRef = useRef(coach);
  coachRef.current = coach;
  const pending = useRef<((said: boolean) => void) | null>(null);
  const held = useRef(false);
  const startedAt = useRef(0);
  // The dB amplitude envelope of the current attempt (brave-mic onFrame), for acoustic strategy
  // detection (attack slope, first-syllable voicing). Reset at the start of each attempt.
  const framesBuf = useRef<{ t: number; db: number }[]>([]);
  const currentWord = useRef<string | undefined>(undefined);
  const attempt = useRef<AttemptInfo>({ heldMs: 0, smoothStart: false, hints: [], matched: false, transcribed: false, voicedMs: 0, verdict: 'nothing' });
  // The mic senses SPEECH, not just noise: to move on, the child must actually SAY THE WORD. When
  // on-device speech recognition is available we require the (loosely) matched target word; if it
  // isn't (e.g. Speech Recognition permission is off) we accept a real spoken attempt so the game
  // stays playable. The chosen strategy is detected and celebrated as a bonus (Fin claps on a clean
  // word+strategy hit) but never blocks. Wrong word → a gentle "say X" and another try.
  const settle = (heardSomething: boolean) => {
    const resolve = pending.current;
    const c = coachRef.current;
    attempt.current = { ...attempt.current, heldMs: Date.now() - startedAt.current };
    const a = attempt.current;
    const canMatch = isWordMatchAvailable();
    const verdict: Verdict = !heardSomething
      ? 'nothing'
      : judgeAttempt(c.strategy, {
          matched: a.matched,
          canMatchWord: canMatch,
          smoothStart: a.smoothStart,
          hints: a.hints,
          heldMs: a.heldMs,
        });
    attempt.current = { ...attempt.current, verdict };
    // A real attempt is the floor: enough voicing to be a word, not a tap or just the tail
    // fragment of one. (voicedMs = real voiced speech; heldMs backstops very soft voices.)
    const spoke = a.voicedMs >= MIN_VOICE_MS || (heardSomething && a.heldMs >= 500);
    // Did the child use the CHOSEN strategy? Strategy is sensed from onset/duration (reliable),
    // NOT from exact-word recognition — it's celebrated as a bonus but never blocks.
    const feats = extractAcoustics(framesBuf.current, getFloorDb());
    const sig = { matched: a.matched, canMatchWord: canMatch, smoothStart: a.smoothStart, hints: a.hints, heldMs: a.heldMs, attackMs: feats.attackMs, firstVoicedMs: feats.firstVoicedMs };
    const strategyOk = c.strategy === 'all' ? anyVerifiableStrategy(sig) : usedStrategy(c.strategy, sig);
    // The WORD is the goal: to advance (outside self-grade) the child must actually SAY THE RIGHT
    // WORD. When speech recognition can run we require the (loosely/phonetically) matched word; when
    // it can't (permission off / unavailable) we accept a real spoken attempt so the game stays
    // playable. The chosen strategy is sensed and celebrated as a bonus, but no longer blocks.
    // Require the right word to advance — the SAME strictness as Strategy Coach (which passes only
    // when the recognizer actually heard the target). When the recognizer can run, the child must
    // say the (loosely / phonetically) matched word; a clear sound that isn't the word gets a gentle
    // retry instead of a free pass — this is what stops "any noise works." Only when the recognizer
    // genuinely can't run (permission off / unavailable) do we fall back to accepting a real spoken
    // attempt, so the mic is never dead. (Strategy stays a celebrated bonus, never a blocker.)
    const wordOk = !canMatch || a.matched;
    // Self-grade: a real attempt shows the ✓/✗ the child taps. Otherwise: right word → advance.
    const selfGrade = gradeModeRef.current === 'self';
    const result = selfGrade ? spoke : spoke && wordOk;
    if (spoke) noteGameAttempt(result); // tally for the therapist's session record
    if (resolve) {
      const w = currentWord.current;
      if (!spoke) {
        if (heardSomething) {
          setMicNote({ kind: 'encourage', text: w ? `I'm listening — say "${w}"!` : "I'm listening — say it!", at: Date.now() });
        }
      } else if (selfGrade) {
        // The ✓/✗ overlay (MicButton) decides; no mic note needed here.
      } else if (!wordOk) {
        // Heard a clear attempt, but not the target word — gentle retry on the WORD.
        setMicNote({ kind: 'encourage', text: w ? `Let's try again — say "${w}"!` : 'Try that word again!', at: Date.now() });
      } else if (strategyOk) {
        // Right word AND the chosen strategy — the full win.
        setMicNote({ kind: 'bonus', text: `${c.icon} Perfect — ${c.label}!`, at: Date.now() });
      } else {
        // Right word; advance and warmly nudge the strategy for next time.
        setMicNote({ kind: 'bonus', text: w ? `⭐ You said "${w}"! ${c.cue}` : `⭐ Nice! ${c.cue}`, at: Date.now() });
      }
    }
    pending.current = null;
    held.current = false;
    releaseHeld = null;
    mic.stop();
    if (resolve) resolve(result);
  };
  const mic = useBraveMic({
    mode: 'targetWord',
    holdToTalk: true,
    onTargetAttempt: (a) => {
      attempt.current = { ...attempt.current, matched: a.matched, transcribed: a.transcribed, voicedMs: a.voicedMs };
      settle(a.heardSomething);
    },
    onFluencyHint: (hint) => {
      // Collect the engine's signals; settle() turns them into the verdict for the active strategy.
      if (hint === 'smoothStart') {
        attempt.current = { ...attempt.current, smoothStart: true };
      } else {
        attempt.current = { ...attempt.current, hints: [...attempt.current.hints, hint] };
      }
    },
    onFrame: (db, t) => {
      // Record the envelope for this attempt (cap ~60s at 20ms frames) so settle() can read the
      // attack slope and first-syllable voicing.
      const buf = framesBuf.current;
      if (buf.length < 3000) buf.push({ t, db });
    },
    onVoiceStart: () => {
      if (micNote?.kind === 'encourage') setMicNote(null);
    },
    onSilence: (sec) => {
      if (sec === 5) setMicNote({ kind: 'encourage', text: "You've got this!", at: Date.now() });
    },
    onListeningChange: (on) => {
      // Interrupted (backgrounded, a call…) mid-attempt: end neutrally.
      if (!on && pending.current) settle(false);
    },
  });
  const say = useCallback(
    async (word?: string) => {
      if (pending.current) return false;
      setMicNote(null);
      held.current = true;
      startedAt.current = Date.now();
      currentWord.current = word;
      attempt.current = { heldMs: 0, smoothStart: false, hints: [], matched: false, transcribed: false, voicedMs: 0, verdict: 'nothing' };
      framesBuf.current = [];
      return new Promise<boolean>((resolve) => {
        pending.current = resolve;
        if (FAKE_MIC) {
          // Dev-only flow test (no audio): a longer hold simulates using a slow/stretchy strategy
          // and passes; a quick tap fails with the strategy cue. Mirrors the real verdict path.
          releaseHeld = () => {
            const ms = Date.now() - startedAt.current;
            const c = coachRef.current;
            const verdict = judgeAttempt(c.strategy, {
              matched: true,
              canMatchWord: false,
              smoothStart: ms >= 1500,
              hints: [],
              heldMs: ms,
            });
            attempt.current = { heldMs: ms, smoothStart: ms >= 1500, hints: [], matched: true, transcribed: true, voicedMs: ms, verdict };
            const heard = ms >= 300;
            if (heard) {
              if (verdict === 'success') setMicNote({ kind: 'bonus', text: `${c.icon} Perfect — you did it!`, at: Date.now() });
              else setMicNote({ kind: 'bonus', text: `${c.icon} ${c.cue}`, at: Date.now() });
            }
            pending.current = null;
            held.current = false;
            releaseHeld = null;
            resolve(heard);
          };
          return;
        }
        releaseHeld = () => {
          held.current = false;
          if (pending.current) mic.release();
        };
        mic.start(word).then((ok) => {
          // No permission, or the finger already lifted (e.g. while the permission prompt was up).
          if (!ok || !held.current) settle(false);
        });
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  return {
    say,
    listening: mic.listening,
    /** Live mic volume while listening (for breath / power meters). */
    level: mic.volume,
    denied: mic.permissionDenied,
    /** Read inside MicButton's onResult: how long it was held and whether it started smoothly. */
    lastAttempt: () => attempt.current,
  };
}

/* ------------------------------------------------------------------ */
/* Fin's reactions                                                      */
/* ------------------------------------------------------------------ */

export type FinMood = { action: CharacterAction; line: string };

/** Fin's pose + line, with helpers for the usual beats. */
export function useFinMood(initial: string) {
  const [mood, setMood] = useState<FinMood>({ action: 'wave', line: initial });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );
  const set = useCallback((action: CharacterAction, line: string, backToIdleMs = 0) => {
    if (timer.current) clearTimeout(timer.current);
    setMood({ action, line });
    if (backToIdleMs) timer.current = setTimeout(() => setMood((m) => ({ ...m, action: 'idle' })), backToIdleMs);
  }, []);
  return {
    mood,
    say: (line: string, action: CharacterAction = 'talking') => set(action, line, 2200),
    // A correct attempt = Fin claps (the app's reward for word + strategy done right).
    cheer: (line?: string) => set('clap', line ?? pick(CHEER_LINES), 2000),
    listen: () => set('listening', "I'm listening…"),
    retry: () => set('encourage', 'Hold the mic and try again!', 2400),
    think: (line: string) => set('thinking', line),
    /** Any pose + line (stays until the next change). */
    set,
  };
}

/* ------------------------------------------------------------------ */
/* Layout                                                               */
/* ------------------------------------------------------------------ */

const TOP_BAR = 76; // floating back button + title, over the scene
const SIDE_W = 300; // landscape: Fin + mic column on the right (incl. its padding)
const SIDE_H = 220; // portrait: Fin + mic row along the bottom
const PAD = 20;

/**
 * Where a game draws. The game's scene fills the whole screen (`fullWidth` × `fullHeight`, drawn
 * via GameStage's `scene` prop); the play rect (`x`, `y`, `width` × `height`, in screen points) is
 * the part not covered by the floating top bar and the Fin + mic panel — put everything the kid
 * taps or reads there. GameStage renders `children` inside the play rect, so children lay out
 * from (0, 0) at `width` × `height`.
 */
export type AreaSize = { x: number; y: number; width: number; height: number; fullWidth: number; fullHeight: number };

export function useAreaSize(): AreaSize {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const landscape = W > H;
  const y = insets.top + TOP_BAR;
  const bottom = insets.bottom + PAD;
  return landscape
    ? { x: PAD, y, width: W - PAD - SIDE_W, height: H - y - bottom, fullWidth: W, fullHeight: H }
    : { x: PAD, y, width: W - PAD * 2, height: H - y - bottom - SIDE_H, fullWidth: W, fullHeight: H };
}

/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */

/**
 * Full-screen game layout. No boxes: the game's `scene` (sky, court, meadow…) fills the whole
 * screen edge to edge, the play pieces (`children`) sit in the play rect from useAreaSize(), and
 * the back button, title, progress, Fin and the mic float on top of the scene.
 */
export function GameStage({
  game,
  progress,
  mood,
  mic,
  children,
  scene,
  won,
  onPlayAgain,
  sideFin = true,
}: {
  game: GameInfo;
  /** Hide Fin from the side when the game itself shows him (Feed Fin). */
  sideFin?: boolean;
  /** e.g. "3 / 8" */
  progress?: string;
  mood: FinMood;
  /** The mic (or a hint when nothing to say right now). */
  mic: ReactNode;
  /** The game's world, drawn full screen behind everything (size it with useAreaSize().fullWidth/fullHeight). */
  scene?: ReactNode;
  children: ReactNode;
  won: boolean;
  onPlayAgain: () => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const area = useAreaSize();
  const landscape = area.fullWidth > area.fullHeight;
  const [c1, c2] = game.badge.colors;

  // Record a session the first time this game is won (and again on replay). This is the single
  // place every game funnels through, so it fixes "no progress / empty Archives" for all of them.
  const { strategyChoice, activeStrategy } = useStrategy();
  const stratRef = useRef({ choice: strategyChoice, active: activeStrategy });
  stratRef.current = { choice: strategyChoice, active: activeStrategy };
  const recordedRef = useRef(false);
  const startRef = useRef(Date.now());
  useEffect(() => {
    if (won && !recordedRef.current) {
      recordedRef.current = true;
      const { attempts, correct } = readGameStats();
      const { choice, active } = stratRef.current;
      const strategyName = choice === 'all' ? 'Any' : STRATEGY_META[active].label;
      const fluencyScore = attempts ? Math.round((correct / attempts) * 100) : 0;
      saveSession({
        gameName: game.name,
        strategyName,
        wordsAttempted: attempts,
        wordsCorrect: correct,
        fluencyScore,
        strategyScore: fluencyScore,
        starsEarned: 3,
        durationSeconds: Math.max(1, Math.round((Date.now() - startRef.current) / 1000)),
      });
    } else if (!won) {
      recordedRef.current = false;
      resetGameStats();
      startRef.current = Date.now();
    }
  }, [won, game.name]);

  const side = landscape
    ? { left: area.fullWidth - SIDE_W, top: area.y, width: SIDE_W - PAD, height: area.height }
    : { left: PAD, top: area.y + area.height + 12, width: area.width, height: SIDE_H - 12 };

  return (
    <View style={styles.fill}>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {ART_SCENES[game.id] ? (
          // Full-screen AI scene art for this game (landscape / portrait variants).
          <ExpoImage
            source={landscape ? ART_SCENES[game.id].l : ART_SCENES[game.id].p}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
          />
        ) : (
          scene ?? <LinearGradient colors={[`${c1}55`, '#F7F8FC', `${c2}33`]} style={StyleSheet.absoluteFill} />
        )}
      </View>

      <View
        style={{ position: 'absolute', left: area.x, top: area.y, width: area.width, height: area.height }}
        pointerEvents="box-none">
        <AutoFit>{children}</AutoFit>
      </View>

      <View style={[styles.topBar, { top: insets.top }]} pointerEvents="box-none">
        <CircleButton icon="back" label="Back to games" onPress={() => router.back()} />
        <View style={styles.titlePill}>
          <GameBadge badge={game.badge} id={`stage-${game.id}`} size={44} />
          <T size={26} weight="title" numberOfLines={1}>
            {game.name}
          </T>
        </View>
        <View style={{ flex: 1 }} pointerEvents="none" />
        {progress ? (
          <View style={[styles.progress, { backgroundColor: c2 }]}>
            <T size={20} weight="fun" color="#FFFFFF">
              {progress}
            </T>
          </View>
        ) : null}
      </View>

      <View
        style={[{ position: 'absolute', ...side }, landscape ? styles.side : styles.sideRow]}
        pointerEvents="box-none">
        {sideFin ? (
          <View style={styles.finWrap} pointerEvents="none">
            <Character kind="fin" size={landscape ? 220 : 180} action={mood.action} outfit={game.outfit} />
          </View>
        ) : null}
        <View
          style={
            landscape
              ? { alignItems: 'center', gap: 14 }
              : { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }
          }
          pointerEvents="box-none">
          <Animated.View
            key={mood.line}
            entering={FadeInDown.duration(200)}
            style={[styles.bubble, !landscape && { flex: 1, maxWidth: 420 }]}>
            <T size={20} weight="bold" style={{ textAlign: 'center' }}>
              {mood.line}
            </T>
          </Animated.View>
          {mic}
        </View>
      </View>
      {won ? <WinOverlay game={game} onPlayAgain={onPlayAgain} /> : null}
    </View>
  );
}

/** Centers the play pieces in the play rect, scaling them up (or down) so the game fills it. */
function AutoFit({ children }: { children: ReactNode }) {
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [content, setContent] = useState<{ w: number; h: number } | null>(null);
  const scale =
    area && content && content.w > 0 && content.h > 0 ? Math.min(area.w / content.w, area.h / content.h, 1.7) : 1;
  return (
    <View
      style={styles.area}
      pointerEvents="box-none"
      onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <View
        style={{ transform: [{ scale }], opacity: content ? 1 : 0 }}
        pointerEvents="box-none"
        onLayout={(e) => setContent({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {children}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Mic                                                                  */
/* ------------------------------------------------------------------ */

export function MicButton({
  word,
  enabled,
  onResult,
  say,
  listening,
  hint = 'Pick one first!',
  showWord = true,
}: {
  /** The word to say, or null when the child still has to choose (shows `hint`). */
  word: string | null;
  enabled: boolean;
  onResult: (said: boolean) => void;
  say: (word?: string) => Promise<boolean>;
  listening: boolean;
  hint?: string;
  /** Show the "SAY <word>" card above the mic (off when the screen shows the word itself). */
  showWord?: boolean;
}) {
  const note = useMicNote();
  const { gradeMode } = useGameSettings();
  const [awaiting, setAwaiting] = useState(false);
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = listening
      ? withRepeat(withSequence(withTiming(1.12, { duration: 420 }), withTiming(1, { duration: 420 })), -1)
      : withSpring(1);
  }, [listening, pulse]);
  // While listening, the ring grows + brightens with the child's actual voice level, so you can SEE
  // the mic hearing you. (If it never moves while you talk, the mic isn't capturing.)
  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: listening ? 1 + micVolume.value * 1.1 : pulse.value }],
    opacity: listening ? 0.25 + micVolume.value * 0.65 : 0,
  }));

  const ready = enabled && !!word && !listening && !awaiting;
  const [holding, setHolding] = useState(false);
  const down = async () => {
    if (!ready || holding) return;
    setHolding(true);
    const pressedAt = Date.now();
    const said = await say(word ?? undefined);
    setHolding(false);
    const spoke = said || (__DEV__ && Date.now() - pressedAt >= 1500);
    // Self-grade: once they've spoken, the child taps ✓/✗ to decide. Auto mode: the mic already did.
    if (gradeMode === 'self' && spoke) setAwaiting(true);
    else onResult(spoke);
  };
  const grade = (ok: boolean) => {
    setAwaiting(false);
    onResult(ok);
  };
  const up = () => releaseHeld?.();
  const active = listening || holding;

  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      {showWord && (
        <View style={styles.wordCard}>
          {word ? (
            <>
              <T size={14} weight="heavy" color="#6E6B88">
                SAY
              </T>
              <T size={40} weight="fun" color={BRAND}>
                {word}
              </T>
            </>
          ) : (
            <T size={18} weight="bold" color="#6E6B88">
              {hint}
            </T>
          )}
        </View>
      )}
      {awaiting ? (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <T size={16} weight="bold" color="#4B4868">
            Did you say it well?
          </T>
          <View style={{ flexDirection: 'row', gap: 22 }}>
            <Pressable accessibilityLabel="Got it right" onPress={() => grade(true)} style={({ pressed }) => [styles.judge, { backgroundColor: '#16A34A' }, pressed && { opacity: 0.8 }]}>
              <Icon name="check" size={40} color="#FFFFFF" strokeWidth={3} />
            </Pressable>
            <Pressable accessibilityLabel="Try again" onPress={() => grade(false)} style={({ pressed }) => [styles.judge, { backgroundColor: '#E5484D' }, pressed && { opacity: 0.8 }]}>
              <Icon name="close" size={40} color="#FFFFFF" strokeWidth={3} />
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={word ? `Hold and say ${word}` : 'Microphone'}
          accessibilityHint="Hold the button while you talk, then let go"
          accessibilityState={{ disabled: !ready && !active }}
          onPressIn={down}
          onPressOut={up}
          style={{ opacity: ready || active ? 1 : 0.45 }}>
          <View style={styles.micWrap}>
            <Animated.View style={[styles.micRing, ring]} />
            <LinearGradient
              colors={active ? ['#FF9A76', CORAL] : ['#2A86C4', BRAND]}
              style={[styles.mic, active && { transform: [{ scale: 0.94 }] }]}>
              <Icon name="mic" size={46} color="#FFFFFF" strokeWidth={2.6} />
            </LinearGradient>
          </View>
        </Pressable>
      )}
      {note && Date.now() - note.at < 2500 && (note.kind === 'bonus' || active) ? (
        <Animated.View key={note.at} entering={ZoomIn.springify().damping(10)}>
          <T size={17} weight="heavy" color={note.kind === 'bonus' ? '#D97706' : BRAND}>
            {note.text}
          </T>
        </Animated.View>
      ) : (
        <View style={[styles.micNote, !(active || ready) && { opacity: 0 }]}>
          <T size={15} weight="bold" color="#4B4868">
            {active ? 'Listening… let go when done' : 'Hold the mic and say it'}
          </T>
        </View>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Win                                                                  */
/* ------------------------------------------------------------------ */

function WinOverlay({ game, onPlayAgain }: { game: GameInfo; onPlayAgain: () => void }) {
  const router = useRouter();
  const [firstTime] = useState(() => earnBadge(game.id));
  useEffect(() => {
    finSpeak('celebrate');
  }, []);
  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.overlay}>
      <ConfettiRain count={60} burst />
      <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.winCard}>
        <Character kind="fin" size={240} action="celebrate" outfit={game.outfit} />
        <GameBadge badge={game.badge} id={`win-${game.id}`} size={170} name={game.name} />
        <T size={42} weight="fun" color={game.badge.colors[1]}>
          You did it!
        </T>
        <T size={20} weight="bold" style={{ textAlign: 'center' }}>
          {firstTime ? `You earned the ${game.name} badge!` : `${game.name} badge — earned again!`}
        </T>
        <View style={styles.winButtons}>
          <Bouncy onPress={onPlayAgain} accessibilityLabel="Play again">
            <View style={[styles.winBtn, { backgroundColor: BRAND }]}>
              <T size={22} weight="title" color="#FFFFFF">
                Play again
              </T>
            </View>
          </Bouncy>
          <Bouncy onPress={() => router.back()} accessibilityLabel="Back to games">
            <View style={[styles.winBtn, { backgroundColor: '#FFFFFF', borderWidth: 2.5, borderColor: BRAND }]}>
              <T size={22} weight="title" color={BRAND}>
                All games
              </T>
            </View>
          </Bouncy>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Small shared bits                                                    */
/* ------------------------------------------------------------------ */

/** A big rounded tile with a word on it (grids in Tic-Tac-Toe, Bingo, Memory Match). */
export function WordTile({
  word,
  size,
  selected,
  done,
  color = BRAND,
  onPress,
  children,
}: {
  word?: string;
  size: number;
  selected?: boolean;
  done?: boolean;
  color?: string;
  onPress?: () => void;
  children?: ReactNode;
}) {
  return (
    <Bouncy waitForFlip={false} onPress={onPress} disabled={!onPress} accessibilityLabel={word ?? 'square'}>
      <View
        style={[
          styles.tile,
          {
            width: size,
            height: size,
            borderColor: selected ? CORAL : 'rgba(26,111,168,0.18)',
            borderWidth: selected ? 5 : 2,
            backgroundColor: done ? `${color}22` : '#FFFFFF',
          },
        ]}>
        {children ?? (
          <T size={Math.min(30, size / 4.2)} weight="title" color={color}>
            {word}
          </T>
        )}
      </View>
    </Bouncy>
  );
}

export function PermissionNote() {
  return (
    <T size={15} color="#B45309" style={{ textAlign: 'center', maxWidth: 260 }}>
      Fin needs the microphone. Ask a grown-up to turn it on in Settings.
    </T>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: TOP_BAR,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 24,
  },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    paddingLeft: 6,
    paddingRight: 22,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.9)',
    maxWidth: 520,
  },
  progress: { borderRadius: 20, paddingHorizontal: 18, height: 44, justifyContent: 'center' },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  side: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  sideRow: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 12 },
  finWrap: { alignItems: 'center' },
  bubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingVertical: 12,
    minWidth: 200,
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  wordCard: {
    minWidth: 200,
    minHeight: 76,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderWidth: 2,
    borderColor: 'rgba(26,111,168,0.15)',
  },
  micNote: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: 'rgba(255,255,255,0.85)' },
  judge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#24345F',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  micWrap: { width: 112, height: 112, alignItems: 'center', justifyContent: 'center' },
  micRing: { position: 'absolute', width: 112, height: 112, borderRadius: 56, backgroundColor: CORAL },
  mic: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,24,48,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  winCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 40,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    width: 560,
    maxWidth: '90%',
  },
  winButtons: { flexDirection: 'row', gap: 16, marginTop: 12 },
  winBtn: { minHeight: 68, borderRadius: 34, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  tile: {
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
