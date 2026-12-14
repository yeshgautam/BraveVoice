// Practice mode — the assignment the child's speech therapist set for their student code
// (src/data/practiceAssignments.ts), OR the child's own randomized / customized list.
// Shows the setup (grading, strategy, randomize, customize), the exact items being practiced
// (each with a 3-dot menu to edit / restrategize / delete when it's a custom list), and a big
// Start button that opens the one-item-at-a-time practice screen.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Card, Icon, IconName, Screen, T } from '@/components/app/ui';
import { WordPicker } from '@/components/app/word-picker';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { ALL_WORDS } from '@/constants/phoneme-words';
import { STRATEGIES as STRAT_LIST, STRATEGY_BY_KEY, StrategyKey } from '@/constants/strategies';
import { PracticeWord, useGameSettings } from '@/contexts/game-settings-context';
import { useOnboarding } from '@/contexts/onboarding-context';
import { useStrategy } from '@/contexts/strategy-context';
import { lastPracticeSession } from '@/lib/practice-session';
import { ITEM_TYPE_LABEL, resolveAssignment } from '@/src/data/practiceAssignments';

const BRAND = '#1A6FA8';
const CORAL = '#E8724A';
const DANGER = '#D64550';
const STRAT_KEYS: StrategyKey[] = STRAT_LIST.map((s) => s.key);

// Classify a free-typed entry by word count so the row shows the right tag.
const itemTypeOf = (text: string): 'word' | 'phrase' | 'sentence' => {
  const n = text.trim().split(/\s+/).length;
  return n === 1 ? 'word' : n <= 4 ? 'phrase' : 'sentence';
};

export default function PracticeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { classCode } = useOnboarding();
  const assignment = resolveAssignment(classCode);
  const { gradeMode, setGradeMode, practiceRandom, setPracticeRandom, practiceCustomWords, setPracticeCustomWords } =
    useGameSettings();
  const { activeStrategy, setActiveStrategy, anyStrategy, setAnyStrategy } = useStrategy();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editIdx, setEditIdx] = useState<number | null>(null);

  // Re-read after a practice run so the card shows it's done.
  const [last, setLast] = useState(() => lastPracticeSession(assignment.studentCode));
  useFocusEffect(
    useCallback(() => {
      setLast(lastPracticeSession(assignment.studentCode));
    }, [assignment])
  );

  const doneToday = !!last && new Date(last.date).toDateString() === new Date().toDateString();
  const custom = practiceCustomWords;

  // What's actually being practiced: the custom list if any, else the assignment's items.
  const rows: { key: string; text: string; type: 'word' | 'phrase' | 'sentence'; strategy: StrategyKey; custom: boolean }[] =
    custom.length
      ? custom.map((w, i) => ({ key: `c${i}-${w.text}`, text: w.text, type: itemTypeOf(w.text), strategy: w.strategy, custom: true }))
      : assignment.items.map((item) => ({ key: item.id, text: item.text, type: item.type, strategy: item.strategy, custom: false }));

  const summary = custom.length
    ? `${custom.length} custom ${custom.length === 1 ? 'word' : 'words'}. Say each one — every try counts!`
    : (() => {
        const counts = assignment.items.reduce<Record<string, number>>((acc, i) => {
          acc[i.type] = (acc[i.type] ?? 0) + 1;
          return acc;
        }, {});
        const s = (['word', 'phrase', 'sentence'] as const)
          .filter((k) => counts[k])
          .map((k) => `${counts[k]} ${ITEM_TYPE_LABEL[k].toLowerCase()}${counts[k] > 1 ? 's' : ''}`)
          .join(' · ');
        return `${s}. Say each one — every try counts!`;
      })();

  // Merge newly-picked words into the custom list, giving each a cycling strategy so practice
  // isn't one constant strategy. Existing words keep their strategy.
  const addWords = (words: string[]) => {
    const have = new Set(custom.map((w) => w.text.toLowerCase()));
    const fresh: PracticeWord[] = [];
    words.forEach((w) => {
      const text = w.trim();
      if (!text || have.has(text.toLowerCase())) return;
      have.add(text.toLowerCase());
      fresh.push({ text, strategy: STRAT_KEYS[(custom.length + fresh.length) % STRAT_KEYS.length] });
    });
    setPracticeCustomWords([...custom, ...fresh]);
    setPracticeRandom(false); // a custom list overrides randomize
  };

  const updateWord = (idx: number, next: PracticeWord | null) => {
    const copy = [...custom];
    if (next === null) copy.splice(idx, 1);
    else copy[idx] = next;
    setPracticeCustomWords(copy);
  };

  return (
    <Screen title="Practice" subtitle={`From ${assignment.therapist} · Code ${assignment.studentCode}`}>
      <Card padded style={styles.hero}>
        <Character kind="fin" size={200} routine={doneToday ? ['celebrate', 'proud', 'dance'] : ['wave', 'encourage']} />
        <View style={{ flex: 1, gap: 14 }}>
          <T size={36} weight="title">{assignment.title}</T>
          <T size={19} color={t.subtext}>{summary}</T>
          {doneToday ? (
            <View style={[styles.doneRow, { backgroundColor: `${CANDY.green[1]}22` }]}>
              <Icon name="check" size={22} color={CANDY.green[1]} strokeWidth={3} />
              <T size={17} weight="heavy" color={CANDY.green[1]}>
                Done today — {last!.itemsCompleted} of {last!.itemsTotal} said. Go again for more stars!
              </T>
            </View>
          ) : null}

          <View style={styles.setup}>
            {/* Grading */}
            <Field label="Grading">
              <OptChip icon="mic" label="Fin checks" selected={gradeMode === 'auto'} onPress={() => setGradeMode('auto')} />
              <OptChip icon="check" label="I grade myself" selected={gradeMode === 'self'} onPress={() => setGradeMode('self')} />
            </Field>

            {/* Strategy — drawn glyphs, no emoji */}
            <Field label="Strategy">
              <OptChip small icon="sparkle" label="Any" selected={anyStrategy} onPress={() => setAnyStrategy(true)} />
              {STRAT_LIST.map((s) => (
                <OptChip
                  key={s.key}
                  small
                  icon={s.icon}
                  iconColor={!anyStrategy && activeStrategy === s.key ? '#FFFFFF' : CANDY[s.color][1]}
                  label={s.name}
                  selected={!anyStrategy && activeStrategy === s.key}
                  onPress={() => {
                    setAnyStrategy(false);
                    setActiveStrategy(s.key);
                  }}
                />
              ))}
            </Field>

            {/* Word source */}
            <Field label="Words">
              <OptChip
                icon="sparkle"
                label={practiceRandom ? 'Randomize: On' : 'Randomize'}
                selected={practiceRandom}
                onPress={() => {
                  setPracticeRandom(!practiceRandom);
                  if (!practiceRandom) setPracticeCustomWords([]); // random replaces a custom list
                }}
              />
              <OptChip
                icon="pencil"
                label={custom.length ? `Customized (${custom.length})` : 'Customize'}
                selected={custom.length > 0}
                onPress={() => setPickerOpen(true)}
              />
              {custom.length ? <OptChip icon="close" label="Clear" selected={false} onPress={() => setPracticeCustomWords([])} /> : null}
            </Field>
          </View>

          <Bouncy onPress={() => router.push('/practice-session')} accessibilityLabel="Start practice">
            <View style={[styles.start, { backgroundColor: BRAND }]}>
              <Icon name="mic" size={30} color="#FFFFFF" strokeWidth={2.6} />
              <T size={30} weight="title" color="#FFFFFF">{doneToday ? 'Practice again' : 'Start practice'}</T>
            </View>
          </Bouncy>
        </View>
      </Card>

      <Bouncy onPress={() => router.push('/strategy-coach')} accessibilityLabel="Open Strategy Coach">
        <Card padded style={styles.coachCard}>
          <View style={[styles.coachIcon, { backgroundColor: CORAL }]}>
            <Icon name="sparkle" size={28} color="#FFFFFF" strokeWidth={2.4} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <T size={24} weight="title">Strategy Coach</T>
            <T size={16} color={t.subtext}>
              Practice each strategy on its own — it tells you if you did it, or to try again.
            </T>
          </View>
          <Icon name="chevron" size={26} color={CORAL} strokeWidth={2.8} />
        </Card>
      </Bouncy>

      <View style={styles.listHead}>
        <T size={22} weight="title">What you&apos;ll say</T>
        {custom.length ? <T size={15} weight="bold" color={t.subtext}>Tap ••• to edit</T> : null}
      </View>
      <View style={styles.items}>
        {rows.map((row, i) => {
          const s = STRATEGY_BY_KEY[row.strategy];
          return (
            <Animated.View key={row.key} entering={FadeInDown.delay(40 * i).springify()}>
              <Card style={styles.item}>
                <View style={[styles.num, { backgroundColor: CANDY[s.color][1] }]}>
                  <T size={17} weight="fun" color="#FFFFFF">{i + 1}</T>
                </View>
                <T size={20} weight="heavy" style={{ flex: 1 }} numberOfLines={1}>{row.text}</T>
                <T size={14} weight="heavy" color={row.type === 'sentence' ? CORAL : t.subtext}>
                  {ITEM_TYPE_LABEL[row.type].toUpperCase()}
                </T>
                <View style={styles.stratTag}>
                  <Icon name={s.icon} size={16} color={CANDY[s.color][1]} strokeWidth={2.4} />
                  <T size={14} weight="bold" color={CANDY[s.color][1]}>{s.name}</T>
                </View>
                {row.custom ? (
                  <Bouncy onPress={() => setEditIdx(i)} accessibilityLabel={`Edit ${row.text}`} waitForFlip={false}>
                    <View style={[styles.more, { backgroundColor: t.bg }]}>
                      <Icon name="more" size={20} color={t.label} strokeWidth={2.6} />
                    </View>
                  </Bouncy>
                ) : null}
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
          addWords(words);
          setPickerOpen(false);
        }}
      />

      <WordEditor
        word={editIdx != null ? custom[editIdx] : null}
        onClose={() => setEditIdx(null)}
        onSave={(w) => {
          if (editIdx != null) updateWord(editIdx, w);
          setEditIdx(null);
        }}
        onDelete={() => {
          if (editIdx != null) updateWord(editIdx, null);
          setEditIdx(null);
        }}
      />
    </Screen>
  );
}

// ── A labelled row of chips ──────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const t = useAppTheme();
  return (
    <View style={styles.field}>
      <T size={13} weight="heavy" color={t.subtext} style={styles.fieldLabel}>{label.toUpperCase()}</T>
      <View style={styles.fieldChips}>{children}</View>
    </View>
  );
}

function OptChip({
  label,
  selected,
  small,
  icon,
  iconColor,
  onPress,
}: {
  label: string;
  selected: boolean;
  small?: boolean;
  icon?: IconName;
  iconColor?: string;
  onPress: () => void;
}) {
  const t = useAppTheme();
  return (
    <Bouncy onPress={onPress} accessibilityLabel={label}>
      <View style={[small ? styles.chipSmall : styles.chip, { borderColor: selected ? BRAND : t.border, backgroundColor: selected ? BRAND : 'transparent' }]}>
        {icon ? <Icon name={icon} size={small ? 15 : 18} color={selected ? '#FFFFFF' : iconColor ?? t.text} strokeWidth={2.4} /> : null}
        <T size={small ? 14 : 16} weight="bold" color={selected ? '#FFFFFF' : t.text}>{label}</T>
      </View>
    </Bouncy>
  );
}

// ── Edit one custom word: rename, change strategy, or delete ─────────────────
function WordEditor({
  word,
  onClose,
  onSave,
  onDelete,
}: {
  word: PracticeWord | null;
  onClose: () => void;
  onSave: (w: PracticeWord) => void;
  onDelete: () => void;
}) {
  const t = useAppTheme();
  const [text, setText] = useState('');
  const [strategy, setStrategy] = useState<StrategyKey>('easyOnset');
  // Sync draft when a word opens.
  const openKey = word ? `${word.text}|${word.strategy}` : null;
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  if (word && openKey !== syncedKey) {
    setText(word.text);
    setStrategy(word.strategy);
    setSyncedKey(openKey);
  }
  if (!word) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: t.cardSolid }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <T size={22} weight="titleSoft">Edit word</T>
            <Bouncy onPress={onClose} accessibilityLabel="Close">
              <Icon name="close" size={24} color={t.label} strokeWidth={2.6} />
            </Bouncy>
          </View>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Word or phrase"
            placeholderTextColor={t.subtext}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.editInput, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
          />
          <T size={13} weight="heavy" color={t.subtext}>STRATEGY</T>
          <View style={styles.fieldChips}>
            {STRAT_LIST.map((s) => (
              <OptChip
                key={s.key}
                small
                icon={s.icon}
                iconColor={strategy === s.key ? '#FFFFFF' : CANDY[s.color][1]}
                label={s.name}
                selected={strategy === s.key}
                onPress={() => setStrategy(s.key)}
              />
            ))}
          </View>
          <View style={styles.editActions}>
            <Bouncy onPress={onDelete} accessibilityLabel="Delete word">
              <View style={[styles.deleteBtn, { borderColor: DANGER }]}>
                <Icon name="close" size={20} color={DANGER} strokeWidth={2.8} />
                <T size={16} weight="title" color={DANGER}>Delete</T>
              </View>
            </Bouncy>
            <Bouncy onPress={() => text.trim() && onSave({ text: text.trim(), strategy })} accessibilityLabel="Save word">
              <View style={[styles.saveBtn, { backgroundColor: text.trim() ? BRAND : t.border }]}>
                <Icon name="check" size={20} color="#FFFFFF" strokeWidth={2.8} />
                <T size={16} weight="title" color="#FFFFFF">Save</T>
              </View>
            </Bouncy>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  setup: { gap: 12, marginTop: 4 },
  field: { gap: 7 },
  fieldLabel: { letterSpacing: 0.5 },
  fieldChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  chipSmall: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 9 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 28, marginBottom: 20 },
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
  listHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12, marginTop: 8 },
  items: { gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, minHeight: 64 },
  num: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  stratTag: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 150, justifyContent: 'flex-end' },
  more: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  // editor sheet
  backdrop: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 520, borderRadius: 28, padding: 22, gap: 14 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editInput: { borderWidth: 2, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 20, fontWeight: '700' },
  editActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 2, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 14 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14 },
});
