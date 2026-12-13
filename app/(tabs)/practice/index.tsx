// Practice mode — the assignment the child's speech therapist set for their student code
// (src/data/practiceAssignments.ts). Shows what's in it and a big Start button that opens the
// one-item-at-a-time practice screen; with no assignment, a friendly empty state.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { WordPicker } from '@/components/app/word-picker';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { ALL_WORDS } from '@/constants/phoneme-words';
import { STRATEGY_BY_KEY } from '@/constants/strategies';
import { useGameSettings } from '@/contexts/game-settings-context';
import { useOnboarding } from '@/contexts/onboarding-context';
import { STRATEGIES, useStrategy } from '@/contexts/strategy-context';
import { lastPracticeSession } from '@/lib/practice-session';
import { ITEM_TYPE_LABEL, resolveAssignment } from '@/src/data/practiceAssignments';

const BRAND = '#1A6FA8';
const CORAL = '#E8724A';

export default function PracticeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { classCode } = useOnboarding();
  const assignment = resolveAssignment(classCode);
  const { gradeMode, setGradeMode, practiceRandom, setPracticeRandom, practiceCustomWords, setPracticeCustomWords } =
    useGameSettings();
  const { activeStrategy, setActiveStrategy, anyStrategy, setAnyStrategy } = useStrategy();
  const [pickerOpen, setPickerOpen] = useState(false);

  // Re-read after a practice run so the card shows it's done.
  const [last, setLast] = useState(() => lastPracticeSession(assignment.studentCode));
  useFocusEffect(
    useCallback(() => {
      setLast(lastPracticeSession(assignment.studentCode));
    }, [assignment])
  );

  const doneToday = !!last && new Date(last.date).toDateString() === new Date().toDateString();
  const counts = assignment.items.reduce<Record<string, number>>((acc, i) => {
    acc[i.type] = (acc[i.type] ?? 0) + 1;
    return acc;
  }, {});
  const summary = (['word', 'phrase', 'sentence'] as const)
    .filter((k) => counts[k])
    .map((k) => `${counts[k]} ${ITEM_TYPE_LABEL[k].toLowerCase()}${counts[k] > 1 ? 's' : ''}`)
    .join(' · ');

  return (
    <Screen title="Practice" subtitle={`From ${assignment.therapist} · Code ${assignment.studentCode}`}>
      <Card padded style={styles.hero}>
        <Character
          kind="fin"
          size={200}
          routine={doneToday ? ['celebrate', 'proud', 'dance'] : ['wave', 'encourage']}
        />
        <View style={{ flex: 1, gap: 12 }}>
          <T size={36} weight="title">
            {assignment.title}
          </T>
          <T size={19} color={t.subtext}>
            {summary}. Say each one — every try counts!
          </T>
          {doneToday ? (
            <View style={[styles.doneRow, { backgroundColor: `${CANDY.green[1]}22` }]}>
              <Icon name="check" size={22} color={CANDY.green[1]} strokeWidth={3} />
              <T size={17} weight="heavy" color={CANDY.green[1]}>
                Done today — {last!.itemsCompleted} of {last!.itemsTotal} said. Go again for more stars!
              </T>
            </View>
          ) : null}
          <View style={styles.setup}>
            <View style={styles.setupRow}>
              <OptChip label="🎤 Fin checks" selected={gradeMode === 'auto'} onPress={() => setGradeMode('auto')} />
              <OptChip label="✓ I grade myself" selected={gradeMode === 'self'} onPress={() => setGradeMode('self')} />
            </View>
            <View style={styles.setupWrap}>
              <OptChip small label="✨ Any" selected={anyStrategy} onPress={() => setAnyStrategy(true)} />
              {STRATEGIES.map((s) => (
                <OptChip
                  key={s.key}
                  small
                  label={`${s.icon} ${s.label}`}
                  selected={!anyStrategy && activeStrategy === s.key}
                  onPress={() => {
                    setAnyStrategy(false);
                    setActiveStrategy(s.key);
                  }}
                />
              ))}
            </View>
            {/* Fresh words each run, or pick your own — so practice isn't the same list every time. */}
            <View style={styles.setupRow}>
              <OptChip
                label={practiceRandom ? '🔀 Randomize: On' : '🔀 Randomize words'}
                selected={practiceRandom}
                onPress={() => {
                  setPracticeRandom(!practiceRandom);
                  if (!practiceRandom) setPracticeCustomWords([]); // random replaces a custom list
                }}
              />
            </View>
            <View style={styles.setupRow}>
              <OptChip
                label={practiceCustomWords.length ? `✏️ Customized (${practiceCustomWords.length})` : '✏️ Customize'}
                selected={practiceCustomWords.length > 0}
                onPress={() => setPickerOpen(true)}
              />
              {practiceCustomWords.length ? (
                <OptChip label="✕ Clear" selected={false} onPress={() => setPracticeCustomWords([])} />
              ) : null}
            </View>
            {practiceCustomWords.length ? (
              <View style={styles.setupWrap}>
                {practiceCustomWords.slice(0, 12).map((w) => (
                  <View key={w} style={[styles.chipSmall, { borderColor: t.border }]}>
                    <T size={13} weight="bold" color={t.text}>{w}</T>
                  </View>
                ))}
                {practiceCustomWords.length > 12 ? (
                  <T size={13} color={t.subtext}>+{practiceCustomWords.length - 12} more</T>
                ) : null}
              </View>
            ) : null}
          </View>
          <Bouncy onPress={() => router.push('/practice-session')} accessibilityLabel="Start practice">
            <View style={[styles.start, { backgroundColor: BRAND }]}>
              <Icon name="mic" size={30} color="#FFFFFF" strokeWidth={2.6} />
              <T size={30} weight="title" color="#FFFFFF">
                {doneToday ? 'Practice again' : 'Start practice'}
              </T>
            </View>
          </Bouncy>
        </View>
      </Card>

      <Bouncy onPress={() => router.push('/strategy-coach')} accessibilityLabel="Open Strategy Coach">
        <Card padded style={styles.coachCard}>
          <View style={[styles.coachIcon, { backgroundColor: CORAL }]}>
            <T size={30}>🧠</T>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <T size={24} weight="title">Strategy Coach</T>
            <T size={16} color={t.subtext}>
              Practice each strategy on its own — it tells you if you did it, or to try again.
            </T>
          </View>
          <T size={30} weight="title" color={CORAL}>
            →
          </T>
        </Card>
      </Bouncy>

      <T size={22} weight="title" style={{ marginBottom: 12 }}>
        What you&apos;ll say
      </T>
      <View style={styles.items}>
        {assignment.items.map((item, i) => {
          const s = STRATEGY_BY_KEY[item.strategy];
          return (
            <Animated.View key={item.id} entering={FadeInDown.delay(40 * i).springify()}>
              <Card style={styles.item}>
                <View style={[styles.num, { backgroundColor: CANDY[s.color][1] }]}>
                  <T size={17} weight="fun" color="#FFFFFF">
                    {i + 1}
                  </T>
                </View>
                <T size={20} weight="heavy" style={{ flex: 1 }} numberOfLines={1}>
                  {item.text}
                </T>
                <T size={14} weight="heavy" color={item.type === 'sentence' ? CORAL : t.subtext}>
                  {ITEM_TYPE_LABEL[item.type].toUpperCase()}
                </T>
                <T size={14} weight="bold" color={CANDY[s.color][1]} style={styles.strategy}>
                  {s.name}
                </T>
              </Card>
            </Animated.View>
          );
        })}
      </View>
      <View style={{ height: 150 }} />

      <WordPicker
        pool={pickerOpen ? { title: 'Pick practice words', words: ALL_WORDS } : null}
        onClose={() => setPickerOpen(false)}
        onConfirm={(words) => {
          setPracticeCustomWords([...new Set([...practiceCustomWords, ...words])]);
          setPracticeRandom(false); // a custom list overrides randomize
          setPickerOpen(false);
        }}
      />
    </Screen>
  );
}

function OptChip({ label, selected, small, onPress }: { label: string; selected: boolean; small?: boolean; onPress: () => void }) {
  const t = useAppTheme();
  return (
    <Bouncy onPress={onPress} accessibilityLabel={label}>
      <View style={[small ? styles.chipSmall : styles.chip, { borderColor: selected ? BRAND : t.border, backgroundColor: selected ? BRAND : 'transparent' }]}>
        <T size={small ? 14 : 16} weight="bold" color={selected ? '#FFFFFF' : t.text}>
          {label}
        </T>
      </View>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 16, paddingVertical: 48 },
  setup: { gap: 10, marginTop: 4 },
  setupRow: { flexDirection: 'row', gap: 10 },
  setupWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 2, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, alignItems: 'center' },
  chipSmall: { borderWidth: 2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 28, marginBottom: 28 },
  coachCard: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 28 },
  coachIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, padding: 12 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    minHeight: 80,
    borderRadius: 999,
    paddingHorizontal: 36,
    marginTop: 4,
  },
  items: { gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, minHeight: 64 },
  num: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  strategy: { width: 130, textAlign: 'right' },
});
