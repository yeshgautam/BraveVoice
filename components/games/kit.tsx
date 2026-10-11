// Shared pieces for the voice games.
//
//   useSayWord   — one "say the word" attempt on the shared recording engine. Any real attempt
//                  counts (stutters are never failures); only silence asks for another try.
//   GameStage    — full-screen layout: top bar (back, title, progress), the game area, and Fin
//                  in this game's outfit with a speech bubble and the big mic.
//   MicButton    — the big mic: shows the word to say; hold it down to talk, let go when done.
//   WinOverlay   — confetti, Fin celebrating and the game's badge (saved as earned).
//
// Dev builds only: holding the mic for 1.5s+ counts as "said" even if nothing was heard (the
// simulator has no kid to talk).

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/app/glass';
import { GameBadge } from '@/components/app/game-badge';
import { CircleButton, Icon, T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import { GameInfo } from '@/constants/games';
import { useBraveMic } from '@/hooks/use-brave-mic';
import { earnBadge } from '@/lib/game-badges';
import { finSpeak } from '@/lib/fin-voice';

const BRAND = '#1A6FA8';
const CORAL = '#E8724A';
const CHEERS: CharacterAction[] = ['cheer', 'clap', 'jump', 'proud', 'dance', 'celebrate'];
const CHEER_LINES = ['Great job!', 'You said it!', 'Awesome!', 'Nice and brave!', 'Way to go!', 'Super!'];

export const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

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

/**
 * One "say the word" attempt on BraveMic, hold-to-talk: the mic listens only while the child holds
 * the button (say() on press-in, the button's release ends it). Resolves true for ANY heard
 * attempt — a sloppy or stuttered word is a brave try and counts; the match result is only a
 * bonus signal. Resolves false only if nothing was heard while the button was down.
 */
export function useSayWord() {
  const pending = useRef<((said: boolean) => void) | null>(null);
  const held = useRef(false);
  const settle = (said: boolean) => {
    const resolve = pending.current;
    pending.current = null;
    held.current = false;
    releaseHeld = null;
    mic.stop();
    if (resolve) resolve(said);
  };
  const mic = useBraveMic({
    mode: 'targetWord',
    holdToTalk: true,
    onTargetAttempt: (a) => {
      if (a.matched) setMicNote({ kind: 'bonus', text: 'You said it!', at: Date.now() });
      settle(a.heardSomething);
    },
    onFluencyHint: (hint) => {
      // Bonus only: a smooth start earns a star. Disfluency signals change nothing.
      if (hint === 'smoothStart') setMicNote({ kind: 'bonus', text: '+⭐ Smooth start!', at: Date.now() });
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
      return new Promise<boolean>((resolve) => {
        pending.current = resolve;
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
  return { say, listening: mic.listening, level: mic.volume, denied: mic.permissionDenied };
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
    cheer: (line?: string) => set(pick(CHEERS), line ?? pick(CHEER_LINES), 2000),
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

const TOP_BAR = 70;
const SIDE_W = 330; // landscape: Fin + mic column
const SIDE_H = 236; // portrait: Fin + mic row

/** Size of the game area (matches GameStage's layout), so boards fit portrait and landscape. */
export function useAreaSize() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const landscape = width > height;
  const h = height - insets.top - insets.bottom - TOP_BAR - 16;
  return landscape ? { width: width - 48 - SIDE_W - 12, height: h } : { width: width - 48, height: h - SIDE_H - 12 };
}

/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */

export function GameStage({
  game,
  progress,
  mood,
  mic,
  children,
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
  children: ReactNode;
  won: boolean;
  onPlayAgain: () => void;
}) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const [c1, c2] = game.badge.colors;

  return (
    <View style={styles.fill}>
      <LinearGradient colors={[`${c1}55`, '#F7F8FC', `${c2}33`]} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <CircleButton icon="back" label="Back to games" onPress={() => router.back()} />
          <GameBadge badge={game.badge} id={`stage-${game.id}`} size={52} />
          <T size={30} weight="title" style={{ flex: 1 }} numberOfLines={1}>
            {game.name}
          </T>
          {progress ? (
            <View style={[styles.progress, { backgroundColor: c2 }]}>
              <T size={20} weight="fun" color="#FFFFFF">
                {progress}
              </T>
            </View>
          ) : null}
        </View>
        <View style={[styles.body, { flexDirection: landscape ? 'row' : 'column' }]}>
          <AutoFit>{children}</AutoFit>
          <View style={[styles.side, landscape ? { width: SIDE_W } : styles.sideRow]}>
            {sideFin ? (
              <View style={styles.finWrap}>
                <Character kind="fin" size={landscape ? 240 : 190} action={mood.action} outfit={game.outfit} />
              </View>
            ) : null}
            <View
              style={
                landscape
                  ? { alignItems: 'center', gap: 14 }
                  : { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20 }
              }>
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
        </View>
      </SafeAreaView>
      {won ? <WinOverlay game={game} onPlayAgain={onPlayAgain} /> : null}
    </View>
  );
}

/** Scales the game board up (or down) to fill the play area, so the game is the star of the screen. */
function AutoFit({ children }: { children: ReactNode }) {
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [content, setContent] = useState<{ w: number; h: number } | null>(null);
  const scale =
    area && content && content.w > 0 && content.h > 0 ? Math.min(area.w / content.w, area.h / content.h, 1.7) : 1;
  return (
    <View
      style={styles.area}
      onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      <View
        style={{ transform: [{ scale }], opacity: content ? 1 : 0 }}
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
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = listening
      ? withRepeat(withSequence(withTiming(1.12, { duration: 420 }), withTiming(1, { duration: 420 })), -1)
      : withSpring(1);
  }, [listening, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: listening ? 0.35 : 0 }));

  const ready = enabled && !!word && !listening;
  const [holding, setHolding] = useState(false);
  const down = async () => {
    if (!ready || holding) return;
    setHolding(true);
    const pressedAt = Date.now();
    const said = await say(word ?? undefined);
    setHolding(false);
    onResult(said || (__DEV__ && Date.now() - pressedAt >= 1500));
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
      {note && Date.now() - note.at < 2500 && (note.kind === 'bonus' || active) ? (
        <Animated.View key={note.at} entering={ZoomIn.springify().damping(10)}>
          <T size={17} weight="heavy" color={note.kind === 'bonus' ? '#D97706' : BRAND}>
            {note.text}
          </T>
        </Animated.View>
      ) : (
        <T size={15} weight="bold" color="#6E6B88">
          {active ? 'Listening… let go when done' : ready ? 'Hold the mic and say it' : ' '}
        </T>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 32,
    paddingTop: 8,
    paddingBottom: 6,
  },
  progress: { borderRadius: 20, paddingHorizontal: 18, height: 44, justifyContent: 'center' },
  body: { flex: 1, paddingHorizontal: 24, paddingBottom: 16, gap: 12 },
  area: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  side: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  sideRow: { flexDirection: 'row', minHeight: SIDE_H, gap: 20, paddingHorizontal: 20 },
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
