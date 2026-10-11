// Sound Diagnostic Assessment. The entry point lives in Parent Settings, but the child takes the
// test — hand the iPad over after starting it. The baseline pass applies no strategy; the bonus
// pass re-tests the toughest words with each strategy to see which helps most. Results are shown
// only to the grown-up, never to the child as a score. Never forces a word: any word can be skipped.

import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy, GlassBackground } from '@/components/app/glass';
import { BigButton, BRAND, CORAL, GREEN, Label, Pill, ProgressBar } from '@/components/app/grownup';
import { Card, CircleButton, Icon, T } from '@/components/app/ui';
import { Character, CharacterAction } from '@/components/characters/character';
import { LiveWaveform } from '@/components/games/live-waveform';
import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import { useAppTheme } from '@/constants/app-theme';
import { DIAGNOSTIC_WORDS, DiagnosticWord, SOUND_CATEGORIES, SOUND_CATEGORY_LABEL } from '@/content/diagnosticWords';
import {
  DiagnosticRun,
  DiagnosticWordResult,
  StrategyEffectivenessResult,
  useDiagnostic,
} from '@/contexts/diagnostic-context';
import { STRATEGIES, Strategy } from '@/contexts/strategy-context';
import { useDiagnosticRecording } from '@/game-engine/useDiagnosticRecording';
import { useSpeechMetric } from '@/game-engine/useSpeechMetric';

type Phase = 'intro' | 'baseline' | 'bonusIntro' | 'bonus' | 'complete' | 'results';

const BONUS_WORDS_PER_STRATEGY = 2;
const pictureFor = (word: string) => DIAGNOSTIC_WORDS.find((w) => w.word === word)?.emoji ?? '';

export default function DiagnosticAssessmentScreen() {
  const router = useRouter();
  const { runs, addRun } = useDiagnostic();
  const previousRun = runs.length > 0 ? runs[runs.length - 1] : null;

  const [phase, setPhase] = useState<Phase>('intro');
  const [wordIndex, setWordIndex] = useState(0);
  const [wordResults, setWordResults] = useState<DiagnosticWordResult[]>([]);
  const [bonusPairs, setBonusPairs] = useState<{ strategy: Strategy; word: string }[]>([]);
  const [bonusIndex, setBonusIndex] = useState(0);
  const [bonusResults, setBonusResults] = useState<StrategyEffectivenessResult[]>([]);
  const [noSpeechNote, setNoSpeechNote] = useState(false);

  const diagnostic = useDiagnosticRecording();
  const currentWord: DiagnosticWord | null = DIAGNOSTIC_WORDS[wordIndex] ?? null;
  const currentBonus = bonusPairs[bonusIndex] ?? null;
  const bonusMetric = useSpeechMetric(currentBonus?.strategy ?? 'easyOnset');
  const finishedRunRef = useRef<DiagnosticRun | null>(null);

  const finishRun = (words: DiagnosticWordResult[], strategyResults: StrategyEffectivenessResult[]) => {
    const run: DiagnosticRun = {
      id: `${Date.now()}`,
      date: new Date().toISOString(),
      wordResults: words,
      strategyResults,
    };
    finishedRunRef.current = run;
    addRun(run);
    // Kids see a warm celebration first; the grown-up reveals the results from there.
    setPhase('complete');
  };

  const advanceAfterWord = (results: DiagnosticWordResult[]) => {
    if (wordIndex + 1 < DIAGNOSTIC_WORDS.length) return setWordIndex((i) => i + 1);
    const picked = results
      .filter((w) => w.struggled)
      .map((w) => w.word)
      .slice(0, 6);
    if (picked.length === 0) return finishRun(results, []);
    const pairs: { strategy: Strategy; word: string }[] = [];
    STRATEGIES.forEach((s, i) => {
      for (let j = 0; j < BONUS_WORDS_PER_STRATEGY; j++)
        pairs.push({ strategy: s.key, word: picked[(i * BONUS_WORDS_PER_STRATEGY + j) % picked.length] });
    });
    setBonusPairs(pairs);
    setPhase('bonusIntro');
  };

  const flashNoSpeech = () => {
    setNoSpeechNote(true);
    setTimeout(() => setNoSpeechNote(false), 1600);
  };

  const recordBaselineWord = async () => {
    if (diagnostic.isRecording) return diagnostic.stop();
    if (!currentWord || diagnostic.isPrepping) return;
    setNoSpeechNote(false);
    const result = await diagnostic.start();
    if (diagnostic.permissionDenied) return;
    if (result.noSpeechDetected) return flashNoSpeech();
    const next = [
      ...wordResults,
      { word: currentWord.word, category: currentWord.category, struggled: result.struggled, flags: result.flags },
    ];
    setWordResults(next);
    advanceAfterWord(next);
  };

  // A skipped word is left out of the results (flagged for another day, not a failure).
  const skipBaselineWord = () => {
    if (!currentWord || diagnostic.isRecording || diagnostic.isPrepping) return;
    setNoSpeechNote(false);
    advanceAfterWord(wordResults);
  };

  const nextBonus = (results: StrategyEffectivenessResult[]) => {
    if (bonusIndex + 1 >= bonusPairs.length) finishRun(wordResults, results);
    else setBonusIndex((i) => i + 1);
  };

  const recordBonusAttempt = async () => {
    if (bonusMetric.isRecording) return bonusMetric.stop();
    if (!currentBonus || bonusMetric.isPrepping) return;
    setNoSpeechNote(false);
    const result = await bonusMetric.start();
    if (bonusMetric.permissionDenied) return;
    if (result.noSpeechDetected) return flashNoSpeech();
    const next = [
      ...bonusResults,
      { strategy: currentBonus.strategy, word: currentBonus.word, success: result.success },
    ];
    setBonusResults(next);
    nextBonus(next);
  };

  const skipBonusAttempt = () => {
    if (bonusMetric.isRecording || bonusMetric.isPrepping) return;
    setNoSpeechNote(false);
    nextBonus(bonusResults);
  };

  if (phase === 'intro') {
    return (
      <Shell onBack={() => router.back()}>
        <Character kind="fin" size={260} routine={['wave', 'proud', 'listening', 'lookAt']} />
        <T size={40} weight="title" style={{ textAlign: 'center' }}>
          Sound Diagnostic Assessment
        </T>
        <T size={19} style={{ textAlign: 'center', maxWidth: 640, lineHeight: 28 }}>
          Hand the iPad to your child. Fin will show {DIAGNOSTIC_WORDS.length} words, one at a time — no strategy, just
          natural, unhurried speech. It takes about 5 minutes.
        </T>
        {previousRun ? (
          <Pill label={`Last run: ${new Date(previousRun.date).toLocaleDateString()}`} color={BRAND} />
        ) : null}
        <BigButton label="Start Assessment" icon="mic" onPress={() => setPhase('baseline')} />
      </Shell>
    );
  }

  if (phase === 'baseline' && currentWord) {
    return (
      <WordStep
        total={DIAGNOSTIC_WORDS.length}
        index={wordIndex}
        word={currentWord.word}
        picture={currentWord.emoji}
        prompt="What is this? Say it out loud!"
        rec={diagnostic}
        noSpeech={noSpeechNote}
        onMic={recordBaselineWord}
        onSkip={skipBaselineWord}
        onBack={() => router.back()}
      />
    );
  }

  if (phase === 'bonusIntro') {
    return (
      <Shell>
        <Character kind="fin" size={240} action="encourage" />
        <T size={40} weight="title">
          Nice work!
        </T>
        <T size={20} style={{ textAlign: 'center', maxWidth: 560 }}>
          Now let&apos;s try your trickiest words a few different ways, to see what helps most.
        </T>
        <BigButton label="Continue" icon="chevron" onPress={() => setPhase('bonus')} />
        <Bouncy onPress={() => finishRun(wordResults, [])} accessibilityLabel="Skip this part">
          <T size={16} weight="bold" color={BRAND} style={{ textDecorationLine: 'underline' }}>
            Skip this part
          </T>
        </Bouncy>
      </Shell>
    );
  }

  if (phase === 'bonus' && currentBonus) {
    return (
      <WordStep
        total={bonusPairs.length}
        index={bonusIndex}
        word={currentBonus.word}
        picture={pictureFor(currentBonus.word)}
        prompt={`Say it one more way — ${STRATEGIES.find((s) => s.key === currentBonus.strategy)?.label}!`}
        rec={bonusMetric}
        noSpeech={noSpeechNote}
        onMic={recordBonusAttempt}
        onSkip={skipBonusAttempt}
      />
    );
  }

  if (phase === 'complete') {
    return (
      <Shell>
        <ConfettiRain count={50} burst />
        <Character kind="fin" size={280} action="celebrate" />
        <T size={42} weight="fun" color={BRAND} style={{ textAlign: 'center' }}>
          You found all your sounds!
        </T>
        <T size={20}>Awesome job, sound explorer!</T>
        <BigButton label="Show grown-up results" icon="lock" onPress={() => setPhase('results')} />
      </Shell>
    );
  }

  if (phase === 'results') {
    return <Results run={finishedRunRef.current} previousRun={previousRun} onDone={() => router.back()} />;
  }
  return null;
}

/* ------------------------------------------------------------------ */

function Shell({ children, onBack }: { children: React.ReactNode; onBack?: () => void }) {
  const t = useAppTheme();
  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill}>
        {onBack ? (
          <View style={styles.top}>
            <CircleButton icon="back" label="Back" onPress={onBack} />
          </View>
        ) : null}
        <View style={styles.center}>{children}</View>
      </SafeAreaView>
    </View>
  );
}

type Rec = {
  isRecording: boolean;
  isPrepping: boolean;
  isProcessing: boolean;
  liveWaveform: Parameters<typeof LiveWaveform>[0]['levels'];
};

function WordStep({
  total,
  index,
  word,
  picture,
  prompt,
  rec,
  noSpeech,
  onMic,
  onSkip,
  onBack,
}: {
  total: number;
  index: number;
  word: string;
  picture: string;
  prompt: string;
  rec: Rec;
  noSpeech: boolean;
  onMic: () => void;
  onSkip: () => void;
  onBack?: () => void;
}) {
  const t = useAppTheme();
  const action: CharacterAction = rec.isProcessing ? 'thinking' : rec.isRecording ? 'listening' : 'idle';
  const line = rec.isPrepping
    ? 'Get ready…'
    : rec.isRecording
      ? 'Listening… tap the mic when you are done'
      : rec.isProcessing
        ? 'Thinking…'
        : noSpeech
          ? "Didn't catch that — try again!"
          : prompt;
  return (
    <Shell onBack={onBack}>
      <View style={styles.huntHead}>
        <Icon name="search" size={26} color={BRAND} strokeWidth={2.6} />
        <T size={28} weight="title">
          Sound Hunt
        </T>
        <T size={18} weight="bold" color={t.subtext}>
          {index + 1} / {total}
        </T>
      </View>
      <View style={{ width: 520, flexDirection: 'row' }}>
        <ProgressBar value={(index / total) * 100} color={BRAND} height={12} />
      </View>
      <View style={styles.wordRow}>
        <Animated.View key={word + index} entering={ZoomIn.springify().damping(12)}>
          <Card style={styles.picture}>
            <T size={120} style={{ lineHeight: 150 }}>
              {picture}
            </T>
            <T size={40} weight="fun" color={BRAND}>
              {word.toUpperCase()}
            </T>
          </Card>
        </Animated.View>
        <View style={{ alignItems: 'center', gap: 10, width: 300 }}>
          <Character kind="fin" size={220} action={action} />
          <Animated.View key={line} entering={FadeIn}>
            <Card style={styles.bubble}>
              <T size={18} weight="bold" style={{ textAlign: 'center' }} color={noSpeech ? CORAL : t.text}>
                {line}
              </T>
            </Card>
          </Animated.View>
        </View>
      </View>
      <View style={{ height: 34, justifyContent: 'center' }}>
        {rec.isRecording ? <LiveWaveform levels={rec.liveWaveform} color={CORAL} height={30} /> : null}
      </View>
      <Bouncy
        waitForFlip={false}
        disabled={rec.isPrepping || rec.isProcessing}
        onPress={onMic}
        accessibilityLabel={rec.isRecording ? 'Stop' : `Say ${word}`}>
        <View style={[styles.mic, { backgroundColor: rec.isRecording ? CORAL : BRAND }]}>
          <Icon name="mic" size={46} color="#FFFFFF" strokeWidth={2.6} />
        </View>
      </Bouncy>
      <Bouncy waitForFlip={false} onPress={onSkip} accessibilityLabel="Skip this one">
        <T size={16} weight="bold" color={t.subtext} style={{ textDecorationLine: 'underline' }}>
          Skip this one
        </T>
      </Bouncy>
    </Shell>
  );
}

function Results({
  run,
  previousRun,
  onDone,
}: {
  run: DiagnosticRun | null;
  previousRun: DiagnosticRun | null;
  onDone: () => void;
}) {
  const t = useAppTheme();
  const breakdown = (r: DiagnosticRun) =>
    SOUND_CATEGORIES.map((cat) => {
      const words = r.wordResults.filter((w) => w.category === cat);
      return { category: cat, struggled: words.filter((w) => w.struggled).length, total: words.length };
    }).filter((c) => c.total > 0);

  const categories = useMemo(() => (run ? breakdown(run) : []), [run]);
  const sorted = useMemo(
    () => [...categories].sort((a, b) => b.struggled / b.total - a.struggled / a.total),
    [categories]
  );
  const previous = useMemo(() => (previousRun ? breakdown(previousRun) : null), [previousRun]);
  const best = useMemo(() => {
    if (!run || run.strategyResults.length === 0) return null;
    const by = new Map<Strategy, { success: number; total: number }>();
    for (const r of run.strategyResults) {
      const e = by.get(r.strategy) ?? { success: 0, total: 0 };
      e.total += 1;
      if (r.success) e.success += 1;
      by.set(r.strategy, e);
    }
    return (
      [...by.entries()]
        .map(([strategy, v]) => ({ strategy, rate: v.success / v.total }))
        .sort((a, b) => b.rate - a.rate)[0] ?? null
    );
  }, [run]);

  if (!run) return null;
  const line = (
    c: { category: keyof typeof SOUND_CATEGORY_LABEL; struggled: number; total: number },
    color: string
  ) => (
    <View key={c.category} style={styles.resultLine}>
      <T size={17} weight="bold" style={{ width: 200 }}>
        {SOUND_CATEGORY_LABEL[c.category]}
      </T>
      <ProgressBar value={(c.struggled / c.total) * 100} color={color} />
      <T size={15} color={t.subtext} style={{ width: 90, textAlign: 'right' }}>
        {c.struggled}/{c.total} words
      </T>
    </View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill}>
        <ScrollView contentContainerStyle={styles.results}>
          <T size={44} weight="title">
            Results
          </T>
          <T size={17} color={t.subtext}>
            Baseline pass — {run.wordResults.length} words, no strategy applied.
          </T>

          <Label text="Most difficulty" />
          <Card padded style={{ gap: 14 }}>
            {sorted.slice(0, 2).map((c) => line(c, CORAL))}
          </Card>

          <Label text="Least difficulty" />
          <Card padded style={{ gap: 14 }}>
            {[...sorted]
              .reverse()
              .slice(0, 2)
              .map((c) => line(c, GREEN))}
          </Card>

          {best ? (
            <Card style={styles.recommend} tint="blue">
              <Icon name="sparkle" size={30} color={BRAND} strokeWidth={2.4} />
              <View>
                <T size={15} weight="heavy" color={t.subtext}>
                  TRY STARTING WITH
                </T>
                <T size={28} weight="title" color={BRAND}>
                  {STRATEGIES.find((s) => s.key === best.strategy)?.label}
                </T>
              </View>
            </Card>
          ) : null}

          {previous ? (
            <>
              <Label text="Compared to last run" />
              <Card padded style={{ gap: 10 }}>
                {categories.map((c) => {
                  const p = previous.find((x) => x.category === c.category);
                  if (!p) return null;
                  const better = c.struggled / c.total - p.struggled / p.total <= 0;
                  return (
                    <View key={c.category} style={styles.resultLine}>
                      <T size={17} weight="bold" style={{ flex: 1 }}>
                        {SOUND_CATEGORY_LABEL[c.category]}
                      </T>
                      <Pill label={better ? 'Improved' : 'More difficulty'} color={better ? GREEN : CORAL} />
                    </View>
                  );
                })}
              </Card>
            </>
          ) : null}

          <Card style={styles.disclaimer}>
            <T size={15} color="#8A5A00" style={{ textAlign: 'center', lineHeight: 22 }}>
              This is a helpful pattern snapshot, not a clinical diagnosis — please use your professional judgment
              alongside these results.
            </T>
          </Card>
          <BigButton label="Done" icon="check" onPress={onDone} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { paddingHorizontal: 32, paddingTop: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 40 },
  huntHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: 40 },
  picture: { width: 300, height: 300, alignItems: 'center', justifyContent: 'center', gap: 4 },
  bubble: { paddingHorizontal: 18, paddingVertical: 12 },
  mic: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: '#FFFFFF',
  },
  results: { width: '100%', maxWidth: 900, alignSelf: 'center', padding: 40, gap: 4, paddingBottom: 60 },
  resultLine: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  recommend: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 22, marginTop: 24 },
  disclaimer: { padding: 18, marginVertical: 24, backgroundColor: '#FFF6E0' },
});
