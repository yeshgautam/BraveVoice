// The Practice screen (Duolingo-style): the assignment's items one at a time.
//
//   • The item big and centered, its type ("Word" / "Phrase" / "Sentence") above, a progress bar
//     on top. A speaker button lets Fin read it aloud — never auto-played, so the kid tries first.
//   • Hold the mic and say it (hold-to-talk). While the mic is on, Fin tilts his head to listen.
//   • Saying it at all is a win — stutters, repeats and pauses never count against the kid. Fin
//     does a random fun motion, confetti bursts, he says a happy line, and the next item slides in.
//   • Nothing heard: Fin just tilts his head — never sad — and the kid holds the mic again.
//   • Finish: Fin celebrates, confetti, "Practice complete!", Back home. The run is saved on this
//     device (date, code, items completed, attempts per item) for the therapist sheet.
//
// iPad-first and landscape-friendly; every tap target is at least 64pt.

import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInRight, FadeOutLeft, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy, GlassBackground } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { MicButton, PermissionNote, pick, useSayWord } from '@/components/games/kit';
import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import { FinCorner, FinCornerHandle, SUCCESS_ANIMATIONS } from '@/components/practice/fin-corner';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { ALL_WORDS } from '@/constants/phoneme-words';
import { STRATEGY_BY_KEY } from '@/constants/strategies';
import { useGameSettings } from '@/contexts/game-settings-context';
import { useOnboarding } from '@/contexts/onboarding-context';
import { useStrategy } from '@/contexts/strategy-context';
import { finSpeak } from '@/lib/fin-voice';
import type { FinLineKey } from '@/lib/fin-voice-clips';
import { saveSession } from '@/lib/session-sync/session-data-manager';
import {
  ITEM_TYPE_LABEL,
  PracticeItem,
  PracticeItemType,
  PracticeStrategy,
  resolveAssignment,
} from '@/src/data/practiceAssignments';

// Classify a custom/random entry by length so the screen sizes it right.
const typeForText = (text: string): PracticeItemType => {
  const n = text.trim().split(/\s+/).length;
  return n === 1 ? 'word' : n <= 4 ? 'phrase' : 'sentence';
};
const shuffle = <T,>(a: T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

const STRAT_CYCLE: PracticeStrategy[] = ['easyOnset', 'lightContact', 'slowSpeech', 'stretchySpeech', 'cancellation'];
const BRAND = '#1A6FA8';
const CORAL = '#E8724A';
const INK = '#1A2A3A';
const TEXT_SIZE: Record<PracticeItemType, number> = { word: 110, phrase: 84, sentence: 60 };
const HAPPY_LINES: FinLineKey[] = ['encourage_1', 'encourage_2', 'celebrate'];
const NEXT_DELAY_MS = 1700;
const TRY_AGAIN = 'Hold the mic and try again!';

export default function PracticeSessionScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { classCode } = useOnboarding();
  const assignment = resolveAssignment(classCode);
  const { activeStrategy, anyStrategy } = useStrategy();
  const { practiceRandom, practiceCustomWords } = useGameSettings();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;

  // The list for THIS run: the child's own custom words, a fresh random set, or the assigned list.
  // Built once per screen (a ref) so a random run doesn't reshuffle on every re-render.
  const itemsRef = useRef<PracticeItem[] | null>(null);
  if (itemsRef.current === null) {
    const make = (text: string, i: number, strategy: PracticeStrategy): PracticeItem => ({
      id: `p${i}-${text}`,
      type: typeForText(text),
      text,
      strategy,
    });
    if (practiceCustomWords.length) {
      // Each custom word carries its own strategy (set in Customize / the 3-dot editor).
      itemsRef.current = practiceCustomWords.map((w, i) => make(w.text, i, w.strategy as PracticeStrategy));
    } else if (practiceRandom) {
      // Vary the strategy across random words (unless the child locked one) so it isn't constant.
      const pick = (i: number): PracticeStrategy =>
        anyStrategy ? STRAT_CYCLE[i % STRAT_CYCLE.length] : (activeStrategy as PracticeStrategy);
      itemsRef.current = shuffle(ALL_WORDS).slice(0, 8).map((text, i) => make(text, i, pick(i)));
    } else itemsRef.current = assignment?.items ?? [];
  }
  const items = itemsRef.current;

  // Was this run shared to the therapist? null = not yet chosen on the finish screen.
  const [shared, setShared] = useState<boolean | null>(null);

  const [index, setIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [cheering, setCheering] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const [finished, setFinished] = useState(false);
  const attempts = useRef<Record<string, number>>({});
  const startedAt = useRef(Date.now());
  const fin = useRef<FinCornerHandle>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voice = useSayWord();

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  // Fin listens (head tilt) while the mic is on.
  useEffect(() => {
    if (cheering || finished) return;
    fin.current?.playAnimation(voice.listening ? 'listening' : 'idle');
  }, [voice.listening, cheering, finished]);

  const total = items.length;

  if (!total) {
    return (
      <View style={[styles.fill, styles.center, { backgroundColor: t.bg }]}>
        <GlassBackground />
        <T size={32} weight="title">
          No practice yet! Check back soon.
        </T>
        <BigButton label="Back home" color={BRAND} onPress={() => router.replace('/home')} />
      </View>
    );
  }

  const item = items[index];
  // Honor the strategy the child picked on the Practice screen; "Any" keeps the per-item suggestion.
  const strategy = STRATEGY_BY_KEY[anyStrategy ? item.strategy : activeStrategy];
  const [c1, c2] = CANDY[strategy.color];

  const onResult = (said: boolean) => {
    attempts.current[item.id] = (attempts.current[item.id] ?? 0) + 1;
    if (!said) {
      // Nothing heard: a curious head tilt, never a sad face.
      setNote(TRY_AGAIN);
      fin.current?.playAnimation('headTilt');
      return;
    }
    setNote(null);
    setCheering(true);
    setConfetti((n) => n + 1);
    const done = [...completed, item.id];
    setCompleted(done);
    fin.current?.playAnimation(pick(SUCCESS_ANIMATIONS));
    finSpeak(pick(HAPPY_LINES));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    timer.current = setTimeout(() => {
      setCheering(false);
      if (index + 1 >= items.length) {
        // Reached the end — celebrate. The run is SAVED only after the child chooses whether to
        // send it to their therapist (finish() below), so nothing is shared without consent.
        setFinished(true);
        fin.current?.playAnimation('celebrate');
        return;
      }
      setIndex(index + 1);
    }, NEXT_DELAY_MS);
  };

  // Save the finished run. share=true → also syncs to the cloud so the therapist sees it; false →
  // kept on-device only (still in the child's own Archives).
  const finish = (share: boolean) => {
    const strategyName = [...new Set(items.map((i) => STRATEGY_BY_KEY[i.strategy].name))].join(', ');
    saveSession({
      gameName: 'Practice',
      strategyName,
      wordsAttempted: items.length,
      wordsCorrect: completed.length,
      fluencyScore: items.length ? Math.round((completed.length / items.length) * 100) : 0,
      strategyScore: 0,
      starsEarned: completed.length,
      durationSeconds: Math.round((Date.now() - startedAt.current) / 1000),
      share,
    });
    setShared(share);
  };

  const readAloud = () => {
    if (item.voice && !voice.listening) finSpeak(item.voice);
  };

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        {/* Top: close + progress bar */}
        <View style={styles.topBar}>
          <Bouncy onPress={() => router.back()} accessibilityLabel="Close practice">
            <View style={[styles.square, { backgroundColor: '#FFFFFF', borderColor: t.border }]}>
              <Icon name="close" size={30} color={INK} strokeWidth={2.6} />
            </View>
          </Bouncy>
          <View style={styles.track}>
            <View style={[styles.bar, { width: `${total ? (completed.length / total) * 100 : 0}%` }]} />
          </View>
          <T size={24} weight="fun" color={BRAND}>
            {finished ? total : index + 1} / {total}
          </T>
        </View>

        {finished ? (
          <Animated.View entering={FadeIn.duration(300)} style={[styles.fill, styles.center, styles.finishBody]}>
            <T size={landscape ? 92 : 80} weight="fun" color={CORAL} style={{ textAlign: 'center' }}>
              Practice complete!
            </T>
            <T size={24} weight="bold" color={INK} style={{ textAlign: 'center' }}>
              You said {completed.length} of {total}. Your brave voice is getting stronger!
            </T>
            <View style={styles.stars}>
              {items.map((it, i) => (
                <Animated.View key={it.id} entering={ZoomIn.delay(200 + i * 90).springify()}>
                  <T size={46} weight="fun" color={completed.includes(it.id) ? '#F5A524' : '#D9D7E6'}>
                    ★
                  </T>
                </Animated.View>
              ))}
            </View>
            {shared === null ? (
              <>
                <T size={20} weight="bold" color={INK} style={{ textAlign: 'center' }}>
                  Send this practice to {assignment?.therapist ?? 'your therapist'}?
                </T>
                <View style={styles.finishChoice}>
                  <Bouncy onPress={() => finish(true)} accessibilityLabel="Send to my therapist">
                    <View style={[styles.choiceBtn, { backgroundColor: BRAND }]}>
                      <Icon name="check" size={26} color="#FFFFFF" strokeWidth={2.8} />
                      <T size={22} weight="title" color="#FFFFFF">Send to therapist</T>
                    </View>
                  </Bouncy>
                  <Bouncy onPress={() => finish(false)} accessibilityLabel="Keep it private">
                    <View style={[styles.choiceBtn, { backgroundColor: '#FFFFFF', borderColor: t.border, borderWidth: 2 }]}>
                      <Icon name="lock" size={24} color={INK} strokeWidth={2.6} />
                      <T size={22} weight="title" color={INK}>Keep private</T>
                    </View>
                  </Bouncy>
                </View>
              </>
            ) : (
              <>
                <T size={20} weight="heavy" color={shared ? CANDY.green[1] : t.subtext} style={{ textAlign: 'center' }}>
                  {shared ? `Sent to ${assignment?.therapist ?? 'your therapist'}! 🎉` : 'Kept private — just for you.'}
                </T>
                <BigButton label="Back home" color={BRAND} onPress={() => router.replace('/home')} />
              </>
            )}
          </Animated.View>
        ) : (
          <View style={[styles.fill, styles.center]}>
            <Animated.View
              key={item.id}
              entering={FadeInRight.springify().damping(16)}
              exiting={FadeOutLeft.duration(200)}
              style={styles.itemBlock}>
              <View style={[styles.typePill, { backgroundColor: item.type === 'sentence' ? CORAL : BRAND }]}>
                <T size={18} weight="heavy" color="#FFFFFF">
                  {ITEM_TYPE_LABEL[item.type]}
                </T>
              </View>
              <View style={styles.textRow}>
                <T
                  size={TEXT_SIZE[item.type]}
                  weight="heavy"
                  color={INK}
                  style={{ textAlign: 'center', lineHeight: TEXT_SIZE[item.type] * 1.2, flexShrink: 1 }}>
                  {item.text}
                </T>
                {item.voice ? (
                  <Bouncy onPress={readAloud} waitForFlip={false} accessibilityLabel={`Hear Fin say ${item.text}`}>
                    <View style={[styles.square, { backgroundColor: '#FFFFFF', borderColor: t.border }]}>
                      <Icon name="volume" size={32} color={BRAND} strokeWidth={2.6} />
                    </View>
                  </Bouncy>
                ) : null}
              </View>
              <View style={[styles.strategyChip, { backgroundColor: `${c1}33`, borderColor: `${c2}55` }]}>
                <T size={18} weight="heavy" color={c2}>
                  {strategy.name}
                </T>
                <T size={18} weight="semibold" color={INK}>
                  · {strategy.tagline}
                </T>
              </View>
            </Animated.View>

            <View style={styles.micArea}>
              <MicButton
                word={item.text}
                enabled={!cheering}
                say={voice.say}
                listening={voice.listening}
                onResult={onResult}
                showWord={false}
              />
              {note && !voice.listening ? (
                <Animated.View key={`${item.id}-${attempts.current[item.id]}`} entering={ZoomIn.springify()}>
                  <T size={20} weight="heavy" color={BRAND}>
                    {note}
                  </T>
                </Animated.View>
              ) : null}
              {voice.denied ? <PermissionNote /> : null}
            </View>
          </View>
        )}

        {/* Fin in the bottom-right corner */}
        <View style={finished ? styles.finStage : styles.finCorner} pointerEvents="none">
          <FinCorner ref={fin} size={finished ? 340 : landscape ? 250 : 220} />
        </View>
      </SafeAreaView>
      {confetti > 0 ? <ConfettiRain key={confetti} burst count={50} /> : null}
      {finished ? <ConfettiRain key="finish" burst count={90} /> : null}
    </View>
  );
}

function BigButton({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <View style={[styles.bigButton, { backgroundColor: color }]}>
        <Icon name="home" size={30} color="#FFFFFF" strokeWidth={2.6} />
        <T size={30} weight="title" color="#FFFFFF">
          {label}
        </T>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 32, paddingTop: 12 },
  square: {
    width: 64,
    height: 64,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { flex: 1, height: 22, borderRadius: 11, backgroundColor: '#DCE6F2', overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 11, backgroundColor: CANDY.green[1] },
  itemBlock: { alignItems: 'center', gap: 22, maxWidth: 1000, width: '100%' },
  typePill: { borderRadius: 999, paddingHorizontal: 20, paddingVertical: 7 },
  textRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, width: '100%' },
  strategyChip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 18,
    borderWidth: 2,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  micArea: { alignItems: 'center', gap: 12, marginTop: 40, minHeight: 260 },
  finCorner: { position: 'absolute', right: 24, bottom: 16 },
  // Finish: Fin big and centered above "Practice complete!".
  finStage: { position: 'absolute', top: 170, left: 0, right: 0, alignItems: 'center' },
  finishBody: { gap: 18, paddingTop: 360 },
  stars: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  finishChoice: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
    borderRadius: 999,
    paddingHorizontal: 32,
  },
  bigButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 80,
    borderRadius: 999,
    paddingHorizontal: 44,
    marginTop: 12,
  },
});
