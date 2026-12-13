// Strategy Coach — practice one fluency strategy at a time and get told if you actually DID it.
//
//   • Pick a strategy (or step through all 5). Each is locked to ONE word chosen so that strategy
//     is easiest to detect: Easy Onset→"apple" (vowel start), Stretchy→"sun" (hold the sss),
//     Slow→"yellow", Light Contact→"puppy", Cancellation→"balloon".
//   • Hold the mic and say the word doing the technique. The app's existing on-device word gate
//     (Apple Speech, via useSayWord) checks you said the word; the acoustic engine checks you did
//     the strategy. ✓ pass, or a gentle "try again" with a cue — never a punishment.
//
// This reuses the shipped grading seams (useSayWord → judgeAttempt / extractAcoustics) — no new
// native code and no bundled model. It honors a therapist's locked strategy (only that one shows).

import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy, GlassBackground } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { MicButton, PermissionNote, pick, useSayWord } from '@/components/games/kit';
import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import { useAppTheme } from '@/constants/app-theme';
import { STRATEGIES, Strategy, useStrategy } from '@/contexts/strategy-context';

const BRAND = '#1A6FA8';
const CORAL = '#E8724A';
const INK = '#1A2A3A';

// Each strategy → the one word that makes it easiest to measure, a retry cue, and an accent color.
const WORD: Record<Strategy, string> = {
  easyOnset: 'apple',
  stretchySpeech: 'sun',
  slowSpeech: 'yellow',
  lightContact: 'puppy',
  cancellation: 'balloon',
};
const WHY: Record<Strategy, string> = {
  easyOnset: 'starts with a vowel — a gentle vs hard start is clearest here',
  stretchySpeech: 'the "ssss" is a sound you can hold, so the stretch is easy to measure',
  slowSpeech: 'an easy word to take nice and slow',
  lightContact: 'the soft "p" sounds show light touch',
  cancellation: 'two parts — bump, pause, then say it smooth',
};
const CUE: Record<Strategy, string> = {
  easyOnset: 'Ease in gently — a soft "haaa" before the word.',
  stretchySpeech: 'Streeetch the first sound — hold it long.',
  slowSpeech: 'Nice and slow, like a turtle. No rush!',
  lightContact: 'Soft and light — barely touch the sounds.',
  cancellation: 'If you bump, pause… then say it smooth.',
};
const COLOR: Record<Strategy, [string, string]> = {
  easyOnset: ['#7CC4F2', '#1A6FA8'],
  stretchySpeech: ['#F6B35C', '#E8724A'],
  slowSpeech: ['#9BE0B0', '#2FA36B'],
  lightContact: ['#C9B6F2', '#7A5AD9'],
  cancellation: ['#F2A6C2', '#D14D86'],
};
const CHEERS = ['You did it!', 'Perfect!', 'Brave voice!', 'Nailed it!', 'Awesome!'];

type Feedback = { tone: 'pass' | 'retry'; text: string } | null;

export default function StrategyCoachScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { activeStrategy, setActiveStrategy, setAnyStrategy, locked } = useStrategy();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const voice = useSayWord();

  // While coaching we drill ONE strategy at a time (not "all"). If a therapist locked a strategy,
  // only that one is shown and selectable.
  const list = useMemo(() => (locked ? STRATEGIES.filter((s) => s.key === activeStrategy) : STRATEGIES), [locked, activeStrategy]);
  const [selected, setSelected] = useState<Strategy>(locked ? activeStrategy : 'easyOnset');
  const [mastered, setMastered] = useState<Set<Strategy>>(new Set());
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [confetti, setConfetti] = useState(0);

  // Grading reads the context's active strategy, so keep it in sync with the selected card.
  useEffect(() => {
    setAnyStrategy(false);
    setActiveStrategy(selected);
    setFeedback(null);
  }, [selected, setActiveStrategy, setAnyStrategy]);

  const meta = STRATEGIES.find((s) => s.key === selected)!;
  const word = WORD[selected];
  const [c1, c2] = COLOR[selected];
  const allDone = mastered.size >= list.length;

  const onResult = (_said: boolean) => {
    // Use the acoustic/word VERDICT (not just "spoke"): success = right word + strategy heard.
    const v = voice.lastAttempt().verdict;
    if (v === 'success') {
      setMastered((m) => new Set(m).add(selected));
      setFeedback({ tone: 'pass', text: pick(CHEERS) });
      setConfetti((n) => n + 1);
    } else if (v === 'wrongWord') {
      setFeedback({ tone: 'retry', text: `Let's try "${word}" again!` });
    } else if (v === 'noStrategy') {
      setFeedback({ tone: 'retry', text: CUE[selected] });
    } else {
      setFeedback({ tone: 'retry', text: 'I didn’t hear you — hold the mic and try again.' });
    }
  };

  const goNext = () => {
    const i = list.findIndex((s) => s.key === selected);
    for (let k = 1; k <= list.length; k++) {
      const cand = list[(i + k) % list.length];
      if (!mastered.has(cand.key)) {
        setSelected(cand.key);
        return;
      }
    }
  };

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      {confetti > 0 ? <ConfettiRain key={confetti} /> : null}
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.topBar}>
          <Bouncy onPress={() => router.back()} accessibilityLabel="Close">
            <View style={[styles.square, { backgroundColor: '#FFFFFF', borderColor: t.border }]}>
              <Icon name="close" size={28} color={INK} strokeWidth={2.6} />
            </View>
          </Bouncy>
          <T size={26} weight="title" color={INK}>
            Strategy Coach
          </T>
          <T size={22} weight="fun" color={BRAND}>
            {mastered.size} / {list.length}
          </T>
        </View>

        {/* Strategy chips */}
        <View style={styles.chips}>
          {list.map((s) => {
            const on = s.key === selected;
            const done = mastered.has(s.key);
            const [, accent] = COLOR[s.key];
            return (
              <Bouncy key={s.key} onPress={() => setSelected(s.key)} accessibilityLabel={s.label}>
                <View
                  style={[
                    styles.chip,
                    { borderColor: done ? '#2FA36B' : on ? accent : t.border, backgroundColor: on ? accent : '#FFFFFF' },
                  ]}>
                  <T size={15} weight="heavy" color={on ? '#FFFFFF' : done ? '#2FA36B' : INK}>
                    {done ? '✓ ' : `${s.icon} `}
                    {s.label}
                  </T>
                </View>
              </Bouncy>
            );
          })}
        </View>

        {allDone ? (
          <Animated.View entering={FadeIn.duration(300)} style={[styles.fill, styles.center, { gap: 18 }]}>
            <T size={landscape ? 88 : 72} weight="fun" color={CORAL} style={{ textAlign: 'center' }}>
              All 5 done! 🎉
            </T>
            <T size={22} weight="bold" color={INK} style={{ textAlign: 'center' }}>
              You practiced every strategy. Your brave voice is getting stronger!
            </T>
            <Bouncy onPress={() => setMastered(new Set())} accessibilityLabel="Practice again">
              <View style={[styles.bigBtn, { backgroundColor: BRAND }]}>
                <T size={22} weight="title" color="#FFFFFF">
                  Practice again
                </T>
              </View>
            </Bouncy>
          </Animated.View>
        ) : (
          <View style={[styles.fill, styles.center]}>
            {/* Strategy card */}
            <Animated.View key={selected} entering={FadeInDown.springify().damping(16)} style={[styles.card, { borderColor: c1 }]}>
              <View style={[styles.iconPill, { backgroundColor: c2 }]}>
                <T size={34}>{meta.icon}</T>
              </View>
              <T size={30} weight="title" color={INK}>
                {meta.label}
              </T>
              <T size={17} weight="bold" color="#4B4868" style={{ textAlign: 'center' }}>
                {meta.description}
              </T>
              <View style={styles.wordRow}>
                <T size={16} weight="heavy" color="#6E6B88">
                  SAY
                </T>
                <T size={56} weight="fun" color={c2}>
                  {word}
                </T>
              </View>
              <T size={13} weight="bold" color="#8A87A0" style={{ textAlign: 'center' }}>
                🎯 {WHY[selected]}
              </T>
            </Animated.View>

            {/* Feedback */}
            <View style={styles.feedback}>
              {feedback ? (
                <Animated.View key={`${selected}-${feedback.text}`} entering={ZoomIn.springify().damping(12)}>
                  <T size={24} weight="heavy" color={feedback.tone === 'pass' ? '#2FA36B' : CORAL} style={{ textAlign: 'center' }}>
                    {feedback.tone === 'pass' ? `✓ ${feedback.text}` : feedback.text}
                  </T>
                </Animated.View>
              ) : null}
            </View>

            {/* Mic + next */}
            {voice.denied ? (
              <PermissionNote />
            ) : (
              <MicButton
                word={word}
                enabled
                say={voice.say}
                listening={voice.listening}
                onResult={onResult}
                showWord={false}
              />
            )}
            {mastered.has(selected) ? (
              <Bouncy onPress={goNext} accessibilityLabel="Next strategy">
                <View style={[styles.nextBtn, { backgroundColor: '#2FA36B' }]}>
                  <T size={18} weight="title" color="#FFFFFF">
                    Next strategy →
                  </T>
                </View>
              </Bouncy>
            ) : null}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  square: { width: 52, height: 52, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', paddingHorizontal: 16, paddingBottom: 6 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 2 },
  card: {
    alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 24, borderWidth: 2,
    paddingVertical: 22, paddingHorizontal: 28, maxWidth: 520, marginBottom: 18,
  },
  iconPill: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  wordRow: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 4 },
  feedback: { minHeight: 36, justifyContent: 'center', marginBottom: 6 },
  nextBtn: { marginTop: 16, paddingHorizontal: 26, paddingVertical: 12, borderRadius: 16 },
  bigBtn: { paddingHorizontal: 30, paddingVertical: 14, borderRadius: 18 },
});
