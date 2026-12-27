// Assign Homework — the therapist picks one or more STRATEGIES (multi-select; selected ones lock +
// highlight), a DIFFICULTY (All / Words / Phrases / Sentences), an ACTIVITY (a specific game chosen
// from all games, or Practice), and a GRADING mode (Fin checks or Self check). Everything persists
// to the cloud homework table.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, Label, Pill } from '@/components/app/grownup';
import { Card, Icon, IconName, IconTile, Screen, Segmented, T } from '@/components/app/ui';
import { CandyKey, useAppTheme } from '@/constants/app-theme';
import {
  DIFFICULTY_LEVELS,
  DifficultyLevel,
  FLUENCY_SHAPING_TECHNIQUES,
  STUTTERING_MODIFICATION_TECHNIQUES,
} from '@/constants/therapist-data';
import { GAMES } from '@/constants/games';
import { PHONEME_BANKS, PHONEME_GROUPS, wordsForSound } from '@/constants/phoneme-words';

// The whole word inventory, for the "search all words" picker.
const ALL_WORDS = [...new Set(PHONEME_BANKS.flatMap((p) => [...p.initial, ...p.medial, ...p.final]))].sort();
import { assignHomeworkCloud, CloudStudent, getStudentByIdCloud, HomeworkItem, sendMessageCloud } from '@/lib/accounts/cloud';
import { addCustomWord, getRosterName, listCustomWords } from '@/lib/session-sync/database';

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || '?';

const LOOK: Record<string, { icon: IconName; color: CandyKey }> = {
  'easy-onset': { icon: 'sun', color: 'teal' },
  'slow-speech': { icon: 'timer', color: 'green' },
  'stretchy-speech': { icon: 'music', color: 'orange' },
  cancellations: { icon: 'sparkle', color: 'purple' },
  'light-contact': { icon: 'heart', color: 'pink' },
};
const lookFor = (key: string) => LOOK[key] ?? { icon: 'star' as IconName, color: 'blue' as CandyKey };

const STRATEGIES = [...FLUENCY_SHAPING_TECHNIQUES, ...STUTTERING_MODIFICATION_TECHNIQUES];
const CHOICE_KEY = '__choice__';

export default function AssignHomeworkScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [student, setStudent] = useState<CloudStudent | null>(null);
  const [loadingStudent, setLoadingStudent] = useState(true);
  const [saving, setSaving] = useState(false);

  // Homework config
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('All');
  const [reps, setReps] = useState(1);
  const [activity, setActivity] = useState('Practice'); // a game name, or 'Practice'
  const [grading, setGrading] = useState<'fin' | 'self' | 'choice' | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Practice words: build a list by picking from a sound, searching the whole bank, or typing your
  // own words / phrases / sentences. Empty = the game's default words.
  const [pickedWords, setPickedWords] = useState<string[]>([]);
  const [wordInput, setWordInput] = useState('');
  const [bank, setBank] = useState<string[]>(() => listCustomWords());
  const [showSounds, setShowSounds] = useState(false);
  const [pickerPool, setPickerPool] = useState<{ title: string; words: string[] } | null>(null);

  useEffect(() => {
    let alive = true;
    if (id) {
      void getStudentByIdCloud(id).then((s) => {
        if (alive) {
          setStudent(s);
          setLoadingStudent(false);
        }
      });
    } else {
      setLoadingStudent(false);
    }
    return () => {
      alive = false;
    };
  }, [id]);

  const nameByKey = useMemo(() => new Map(STRATEGIES.map((s) => [s.key, s.name])), []);
  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  if (loadingStudent) {
    return (
      <Screen title="Assign Homework" back>
        <T size={16} color={t.subtext}>Loading…</T>
      </Screen>
    );
  }
  if (!student) {
    return (
      <Screen title="Student not found" back>
        <T size={18}>That student isn&apos;t on your caseload.</T>
      </Screen>
    );
  }

  const label = getRosterName(student.studentCode) || student.studentCode;
  const canAssign = selected.size > 0 && grading != null && !saving;
  const isGame = activity !== 'Practice' && activity !== 'Any'; // a specific game is chosen

  const assignedWords = pickedWords;

  const addPicked = (words: string[]) =>
    setPickedWords((cur) => [...new Set([...cur, ...words.map((w) => w.trim()).filter(Boolean)])]);
  const removePicked = (w: string) => setPickedWords((cur) => cur.filter((x) => x !== w));

  const addWord = () => {
    const v = wordInput.trim();
    if (!v) return;
    addPicked([v]);
    addCustomWord(v); // save to the reusable bank (words / phrases / sentences)
    setBank(listCustomWords());
    setWordInput('');
  };

  const assign = async () => {
    if (!canAssign) return;
    const base = {
      difficulty,
      repetitions: reps,
      game: activity,
      grading: grading!,
      words: assignedWords.length ? assignedWords : undefined,
    };
    const items: HomeworkItem[] = [...selected].map((key) => ({
      technique: key === CHOICE_KEY ? "Child's choice" : nameByKey.get(key) ?? key,
      ...base,
    }));
    setSaving(true);
    const ok = await assignHomeworkCloud(student.studentCode, student.classCode, items);
    // Let the student know right away in the care-team chat.
    let messaged = false;
    if (ok) {
      const techniques = items.map((it) => it.technique).join(', ');
      const where = activity === 'Practice' ? 'Practice' : activity === 'Any' ? 'any activity you like' : activity;
      messaged = await sendMessageCloud(
        student.studentCode,
        `📣 I just sent you new practice! Open your Assign tab to play ${where} with ${techniques}. You've got this! 🐧`
      );
    }
    setSaving(false);
    if (ok) {
      Alert.alert(
        'Sent!',
        messaged
          ? `Homework assigned to ${label}, and a message was sent to let them know.`
          : `Homework assigned to ${label}.`
      );
      router.back();
    } else {
      Alert.alert('Could not assign', 'Please try again.');
    }
  };

  return (
    <Screen
      title="Assign Homework"
      subtitle="Pick the strategies, difficulty, activity and how it's graded."
      back
      right={
        <View style={styles.who}>
          <Avatar initials={initialsOf(label)} size={36} color="blue" />
          <T size={16} weight="heavy" color="#FFFFFF">
            {label}
          </T>
        </View>
      }>
      {/* STRATEGIES — multi-select; selected tiles lock + highlight */}
      <Label text="Strategies" right={<Pill label="Pick one or more" color={BRAND} />} />
      <View style={styles.grid}>
        {STRATEGIES.map((s) => (
          <StrategyTile
            key={s.key}
            name={s.name}
            description={s.description}
            look={lookFor(s.key)}
            selected={selected.has(s.key)}
            onPress={() => toggle(s.key)}
          />
        ))}
        {/* Child's choice */}
        <StrategyTile
          name="Child's choice"
          description="Let the child pick which strategy to practice"
          look={{ icon: 'sparkle', color: 'yellow' }}
          selected={selected.has(CHOICE_KEY)}
          onPress={() => toggle(CHOICE_KEY)}
        />
      </View>

      {/* DIFFICULTY */}
      <Label text="Difficulty" />
      <Segmented
        options={DIFFICULTY_LEVELS.map((d) => ({ key: d, label: d }))}
        value={difficulty}
        onChange={setDifficulty}
      />

      <View style={styles.cols}>
        {/* ACTIVITY: Games | Practice */}
        <View style={{ flex: 1 }}>
          <Label text="Activity" />
          <View style={styles.splitBox}>
            <Half
              icon="games"
              title={isGame ? activity : 'Choose a game'}
              sub="Pick from games"
              active={isGame}
              onPress={() => setPickerOpen(true)}
            />
            <View style={[styles.divider, { backgroundColor: t.hairline }]} />
            <Half
              icon="mic"
              title="Practice"
              sub="Practice mode"
              active={activity === 'Practice'}
              onPress={() => setActivity('Practice')}
            />
            <View style={[styles.divider, { backgroundColor: t.hairline }]} />
            <Half
              icon="star"
              title="Any"
              sub="Child picks"
              active={activity === 'Any'}
              onPress={() => setActivity('Any')}
            />
          </View>
        </View>

        {/* GRADING: Fin checks | Self check */}
        <View style={{ flex: 1 }}>
          <Label text="Grading" right={grading ? undefined : <Pill label="Required" color="#B45309" />} />
          <View style={styles.splitBox}>
            <Half
              icon="sparkle"
              title="Fin checks"
              sub="The app grades"
              active={grading === 'fin'}
              onPress={() => setGrading('fin')}
            />
            <View style={[styles.divider, { backgroundColor: t.hairline }]} />
            <Half
              icon="check"
              title="Self check"
              sub="Child marks it"
              active={grading === 'self'}
              onPress={() => setGrading('self')}
            />
            <View style={[styles.divider, { backgroundColor: t.hairline }]} />
            <Half
              icon="person"
              title="Choice"
              sub="Child picks"
              active={grading === 'choice'}
              onPress={() => setGrading('choice')}
            />
          </View>
        </View>
      </View>

      {/* PRACTICE WORDS */}
      <Label
        text="Practice words"
        right={pickedWords.length ? <Pill label={`${pickedWords.length} picked`} color={BRAND} /> : undefined}
      />
      <Card padded style={{ gap: 12 }}>
        <View style={styles.wordActions}>
          <Bouncy waitForFlip={false} onPress={() => setShowSounds((s) => !s)} accessibilityLabel="Pick from a sound" style={{ flex: 1 }}>
            <View style={[styles.wordAction, { borderColor: showSounds ? BRAND : t.hairline, backgroundColor: showSounds ? t.accentSoft : 'transparent' }]}>
              <Icon name="sparkle" size={18} color={t.accent} strokeWidth={2.4} />
              <T size={14} weight="bold" color={t.text}>Pick a sound</T>
            </View>
          </Bouncy>
          <Bouncy waitForFlip={false} onPress={() => setPickerPool({ title: 'All words', words: ALL_WORDS })} accessibilityLabel="Search all words" style={{ flex: 1 }}>
            <View style={[styles.wordAction, { borderColor: t.hairline }]}>
              <Icon name="book" size={18} color={t.accent} strokeWidth={2.4} />
              <T size={14} weight="bold" color={t.text}>Search words</T>
            </View>
          </Bouncy>
        </View>

        {/* Type your own word, phrase or sentence */}
        <View style={styles.wordRow}>
          <TextInput
            value={wordInput}
            onChangeText={setWordInput}
            placeholder="Type a word, phrase or sentence…"
            placeholderTextColor={t.subtext}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={addWord}
            style={[styles.wordInput, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
          />
          <Bouncy waitForFlip={false} onPress={addWord} accessibilityLabel="Add">
            <Pill label="Add" color={BRAND} solid />
          </Bouncy>
        </View>

        {/* Picked words */}
        {pickedWords.length > 0 ? (
          <>
            <View style={styles.between}>
              <T size={13} weight="bold" color={t.subtext}>PRACTICING ({pickedWords.length})</T>
              <Bouncy waitForFlip={false} onPress={() => setPickedWords([])} accessibilityLabel="Clear all">
                <T size={13} weight="bold" color="#E5484D">Clear all</T>
              </Bouncy>
            </View>
            <View style={styles.chips}>
              {pickedWords.map((w) => (
                <Bouncy key={w} waitForFlip={false} onPress={() => removePicked(w)} accessibilityLabel={`Remove ${w}`}>
                  <View style={[styles.chip, { backgroundColor: t.accentSoft }]}>
                    <T size={14} weight="bold" color={t.accent}>{w}</T>
                    <Icon name="close" size={14} color={t.accent} strokeWidth={2.6} />
                  </View>
                </Bouncy>
              ))}
            </View>
          </>
        ) : (
          <T size={13} color={t.subtext}>No words picked — the game uses its own word list.</T>
        )}

        {/* Your saved bank (words / phrases / sentences) */}
        {bank.filter((w) => !pickedWords.includes(w)).length > 0 ? (
          <>
            <T size={13} weight="bold" color={t.subtext}>YOUR SAVED WORDS &amp; SENTENCES (tap to add)</T>
            <View style={styles.chips}>
              {bank.filter((w) => !pickedWords.includes(w)).slice(0, 30).map((w) => (
                <Bouncy key={w} waitForFlip={false} onPress={() => addPicked([w])} accessibilityLabel={`Add ${w}`}>
                  <View style={[styles.chip, { borderColor: t.hairline, borderWidth: 1.5 }]}>
                    <T size={14} color={t.text}>{w}</T>
                  </View>
                </Bouncy>
              ))}
            </View>
          </>
        ) : null}
      </Card>

      {/* Sound grid (grouped) — tap a sound to multiselect its words */}
      {showSounds ? (
        <View style={{ gap: 4, marginTop: 8 }}>
          {PHONEME_GROUPS.map((group) => (
            <View key={group} style={{ gap: 8 }}>
              <T size={13} weight="heavy" color={t.subtext} style={{ marginTop: 10 }}>
                {group.toUpperCase()}
              </T>
              <View style={styles.soundGrid}>
                {PHONEME_BANKS.filter((p) => p.group === group).map((p) => (
                  <View key={p.key} style={styles.soundCell}>
                    <Bouncy waitForFlip={false} onPress={() => setPickerPool({ title: p.label, words: wordsForSound(p.key) })} accessibilityLabel={p.label}>
                      <Card style={styles.soundTile}>
                        <T size={15} weight="title" numberOfLines={1}>{p.label}</T>
                        <T size={11} color={t.subtext}>{wordsForSound(p.key).length} words</T>
                      </Card>
                    </Bouncy>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <WordPicker
        pool={pickerPool}
        onClose={() => setPickerPool(null)}
        onConfirm={(words) => {
          addPicked(words);
          setPickerPool(null);
        }}
      />

      {/* REPETITIONS */}
      <Label text="Repetitions" />
      <View style={styles.reps}>
        <Stepper icon="close" label="Fewer" onPress={() => setReps((r) => Math.max(1, r - 1))} minus />
        <T size={30} weight="title" style={{ minWidth: 60, textAlign: 'center' }}>
          {reps}
        </T>
        <Stepper icon="plus" label="More" onPress={() => setReps((r) => r + 1)} />
      </View>

      <View style={{ height: 24 }} />
      <BigButton
        label={saving ? 'Assigning…' : `Assign to ${label}`}
        icon="check"
        disabled={!canAssign}
        onPress={() => void assign()}
      />
      {!canAssign && !saving ? (
        <T size={13} color={t.subtext} style={{ textAlign: 'center', marginTop: 10 }}>
          {selected.size === 0 ? 'Pick at least one strategy' : 'Choose a grading mode'} to assign.
        </T>
      ) : null}

      <GamePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(name) => {
          setActivity(name);
          setPickerOpen(false);
        }}
      />
    </Screen>
  );
}

function StrategyTile({
  name,
  description,
  look,
  selected,
  onPress,
}: {
  name: string;
  description: string;
  look: { icon: IconName; color: CandyKey };
  selected: boolean;
  onPress: () => void;
}) {
  const t = useAppTheme();
  return (
    <View style={styles.cell}>
      <Bouncy waitForFlip={false} onPress={onPress} accessibilityLabel={name}>
        <Card
          style={[
            styles.tile,
            selected && { borderColor: BRAND, borderWidth: 3, backgroundColor: t.accentSoft },
          ]}>
          <IconTile icon={look.icon} color={look.color} size={46} />
          <View style={{ flex: 1, gap: 3 }}>
            <T size={17} weight="bold">
              {name}
            </T>
            <T size={13} color={t.subtext} numberOfLines={2}>
              {description}
            </T>
          </View>
          <View style={[styles.lock, { backgroundColor: selected ? BRAND : t.track }]}>
            <Icon name={selected ? 'lock' : 'plus'} size={18} color={selected ? '#FFFFFF' : t.subtext} strokeWidth={2.6} />
          </View>
        </Card>
      </Bouncy>
    </View>
  );
}

function Half({
  icon,
  title,
  sub,
  active,
  onPress,
}: {
  icon: IconName;
  title: string;
  sub: string;
  active: boolean;
  onPress: () => void;
}) {
  const t = useAppTheme();
  return (
    <Bouncy waitForFlip={false} onPress={onPress} accessibilityLabel={title} style={{ flex: 1 }}>
      <View style={[styles.half, active && { backgroundColor: t.accentSoft }]}>
        <Icon name={icon} size={24} color={active ? t.accent : t.subtext} strokeWidth={2.4} />
        <T size={15} weight="bold" color={active ? t.accent : t.text} numberOfLines={1}>
          {title}
        </T>
        <T size={12} color={t.subtext} numberOfLines={1}>
          {sub}
        </T>
      </View>
    </Bouncy>
  );
}

function Stepper({ icon, label, onPress, minus }: { icon: IconName; label: string; onPress: () => void; minus?: boolean }) {
  const t = useAppTheme();
  return (
    <Bouncy waitForFlip={false} onPress={onPress} accessibilityLabel={label}>
      <View style={[styles.step, { borderColor: t.hairline, backgroundColor: t.raised }]}>
        {minus ? (
          <View style={{ width: 16, height: 3, borderRadius: 2, backgroundColor: BRAND }} />
        ) : (
          <Icon name={icon} size={20} color={BRAND} strokeWidth={3} />
        )}
      </View>
    </Bouncy>
  );
}

function GamePicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (name: string) => void }) {
  const t = useAppTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: t.cardSolid }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <T size={20} weight="titleSoft">Choose a game</T>
            <Bouncy onPress={onClose} accessibilityLabel="Close">
              <Icon name="close" size={24} color={t.label} strokeWidth={2.6} />
            </Bouncy>
          </View>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={styles.gameGrid}>
            {GAMES.map((g) => (
              <Bouncy key={g.id} waitForFlip={false} onPress={() => onPick(g.name)} accessibilityLabel={g.name} style={styles.gameCell}>
                <View style={[styles.gameChip, { borderColor: t.hairline, backgroundColor: t.raised }]}>
                  <T size={15} weight="bold" numberOfLines={1}>
                    {g.name}
                  </T>
                </View>
              </Bouncy>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function WordPicker({
  pool,
  onClose,
  onConfirm,
}: {
  pool: { title: string; words: string[] } | null;
  onClose: () => void;
  onConfirm: (words: string[]) => void;
}) {
  const t = useAppTheme();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (pool) {
      setQ('');
      setSel(new Set());
    }
  }, [pool]);
  if (!pool) return null;
  const query = q.trim().toLowerCase();
  const filtered = (query ? pool.words.filter((w) => w.toLowerCase().includes(query)) : pool.words).slice(0, 150);
  const toggle = (w: string) =>
    setSel((prev) => {
      const n = new Set(prev);
      if (n.has(w)) n.delete(w);
      else n.add(w);
      return n;
    });
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: t.cardSolid }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <T size={20} weight="titleSoft">{pool.title}</T>
            <Bouncy onPress={onClose} accessibilityLabel="Close">
              <Icon name="close" size={24} color={t.label} strokeWidth={2.6} />
            </Bouncy>
          </View>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search words…"
            placeholderTextColor={t.subtext}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            style={[styles.wordInput, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
          />
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
            {filtered.map((w) => {
              const on = sel.has(w);
              return (
                <Bouncy key={w} waitForFlip={false} onPress={() => toggle(w)} accessibilityLabel={w}>
                  <View style={[styles.chip, on ? { backgroundColor: BRAND } : { borderColor: t.hairline, borderWidth: 1.5 }]}>
                    <T size={14} weight="bold" color={on ? '#FFFFFF' : t.text}>{w}</T>
                  </View>
                </Bouncy>
              );
            })}
            {filtered.length === 0 ? <T size={14} color={t.subtext}>No matches.</T> : null}
          </ScrollView>
          <BigButton
            label={sel.size ? `Add ${sel.size} word${sel.size === 1 ? '' : 's'}` : 'Add words'}
            icon="check"
            disabled={sel.size === 0}
            onPress={() => onConfirm([...sel])}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wordActions: { flexDirection: 'row', gap: 12 },
  wordAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderRadius: 16, paddingVertical: 14 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: BRAND,
    borderRadius: 26,
    paddingLeft: 6,
    paddingRight: 16,
    height: 52,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginBottom: 8 },
  cell: { width: '48.6%' },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  lock: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start', marginTop: 8 },
  splitBox: { flexDirection: 'row', borderRadius: 20, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: '#0001' },
  half: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 18, paddingHorizontal: 10 },
  divider: { width: StyleSheet.hairlineWidth },
  reps: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  step: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: '#0007', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 680, borderRadius: 28, padding: 20, gap: 14 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gameGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 8 },
  gameCell: { width: '48%' },
  gameChip: { borderWidth: 2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 14 },
  soundGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  soundCell: { width: '31.5%' },
  soundTile: { alignItems: 'center', gap: 3, paddingVertical: 16, paddingHorizontal: 8 },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wordInput: { flex: 1, fontSize: 18, fontWeight: '600', borderWidth: 2, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
});
