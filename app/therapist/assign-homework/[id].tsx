// Assign Homework to one student: Fluency Shaping (prevent stutters) and Stuttering Modification
// (manage in the moment, ages 8+) techniques. Turn a technique on to pick its difficulty
// (Words / Phrases / Sentences), repetitions and game, then assign.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { AMBER, Avatar, BigButton, BRAND, Label, Pill } from '@/components/app/grownup';
import { Card, Icon, IconName, IconTile, Screen, Segmented, T, Toggle } from '@/components/app/ui';
import { CandyKey, useAppTheme } from '@/constants/app-theme';
import {
  DIFFICULTY_LEVELS,
  DifficultyLevel,
  FLUENCY_SHAPING_TECHNIQUES,
  FluencyTechnique,
  GAME_OPTIONS,
  STUTTERING_MODIFICATION_TECHNIQUES,
} from '@/constants/therapist-data';
import { assignHomeworkCloud, CloudStudent, getStudentByIdCloud, HomeworkItem } from '@/lib/accounts/cloud';

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || '?';

type TechniqueState = { enabled: boolean; difficulty: DifficultyLevel; repetitions: number; game: string };

const LOOK: Record<string, { icon: IconName; color: CandyKey }> = {
  'easy-onset': { icon: 'sun', color: 'teal' },
  'slow-speech': { icon: 'timer', color: 'green' },
  'stretchy-speech': { icon: 'music', color: 'orange' },
  cancellations: { icon: 'sparkle', color: 'purple' },
  'light-contact': { icon: 'heart', color: 'pink' },
};

const initial = (tech: FluencyTechnique, enabled: boolean): TechniqueState => ({
  enabled,
  difficulty: 'Words',
  repetitions: 10,
  game: GAME_OPTIONS[tech.key]?.[0] ?? '',
});

export default function AssignHomeworkScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [student, setStudent] = useState<CloudStudent | null>(null);
  const [loadingStudent, setLoadingStudent] = useState(true);
  const [saving, setSaving] = useState(false);
  const [states, setStates] = useState<Record<string, TechniqueState>>(() => {
    const s: Record<string, TechniqueState> = {};
    FLUENCY_SHAPING_TECHNIQUES.forEach((tech) => (s[tech.key] = initial(tech, tech.key === 'easy-onset')));
    STUTTERING_MODIFICATION_TECHNIQUES.forEach((tech) => (s[tech.key] = initial(tech, false)));
    return s;
  });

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

  const assign = async () => {
    if (saving) return;
    const nameByKey = new Map(
      [...FLUENCY_SHAPING_TECHNIQUES, ...STUTTERING_MODIFICATION_TECHNIQUES].map((tt) => [tt.key, tt.name])
    );
    const items: HomeworkItem[] = enabled.map(([key, s]) => ({
      technique: nameByKey.get(key) ?? key,
      difficulty: s.difficulty,
      repetitions: s.repetitions,
      game: s.game,
    }));
    setSaving(true);
    const ok = await assignHomeworkCloud(student.studentCode, student.classCode, items);
    setSaving(false);
    if (ok) {
      Alert.alert('Assigned!', `Homework assigned to ${student.name}.`);
      router.back();
    } else {
      Alert.alert('Could not assign', 'Please try again.');
    }
  };

  const update = (key: string, patch: Partial<TechniqueState>) =>
    setStates((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  const enabled = Object.entries(states).filter(([, s]) => s.enabled);
  const first = enabled[0]?.[1] ?? null;

  const technique = (tech: FluencyTechnique) => {
    const s = states[tech.key];
    const look = LOOK[tech.key] ?? { icon: 'sparkle', color: 'blue' };
    const games = GAME_OPTIONS[tech.key] ?? [];
    return (
      <Card key={tech.key} style={styles.tech}>
        <View style={styles.techHead}>
          <IconTile icon={look.icon} color={look.color} size={52} />
          <View style={{ flex: 1 }}>
            <T size={20} weight="titleSoft">
              {tech.name}
            </T>
            <T size={14} color={t.subtext}>
              {tech.description}
            </T>
          </View>
          <Toggle label={tech.name} value={s.enabled} onChange={(v) => update(tech.key, { enabled: v })} />
        </View>
        {s.enabled ? (
          <View style={[styles.expand, { borderTopColor: t.hairline }]}>
            <T size={13} weight="heavy" color={t.subtext}>
              DIFFICULTY
            </T>
            <Segmented
              options={DIFFICULTY_LEVELS.map((d) => ({ key: d, label: d }))}
              value={s.difficulty}
              onChange={(d) => update(tech.key, { difficulty: d })}
            />
            <View style={styles.repsGame}>
              <View style={{ gap: 8 }}>
                <T size={13} weight="heavy" color={t.subtext}>
                  REPETITIONS
                </T>
                <View style={styles.reps}>
                  <Stepper
                    icon="close"
                    label="Fewer"
                    onPress={() => update(tech.key, { repetitions: Math.max(1, s.repetitions - 1) })}
                    minus
                  />
                  <T size={26} weight="title" style={{ minWidth: 44, textAlign: 'center' }}>
                    {s.repetitions}
                  </T>
                  <Stepper
                    icon="plus"
                    label="More"
                    onPress={() => update(tech.key, { repetitions: s.repetitions + 1 })}
                  />
                </View>
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <T size={13} weight="heavy" color={t.subtext}>
                  GAME
                </T>
                <View style={styles.games}>
                  {games.map((g) => {
                    const on = g === s.game;
                    return (
                      <Bouncy
                        key={g}
                        waitForFlip={false}
                        onPress={() => update(tech.key, { game: g })}
                        accessibilityLabel={g}>
                        <View
                          style={[
                            styles.game,
                            { backgroundColor: on ? BRAND : t.raised, borderColor: on ? BRAND : t.hairline },
                          ]}>
                          <T size={15} weight="bold" color={on ? '#FFFFFF' : t.text}>
                            {g}
                          </T>
                        </View>
                      </Bouncy>
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <Screen
      title="Assign Homework"
      subtitle="Turn on the techniques to practice, then set difficulty, repetitions and a game."
      back
      right={
        <View style={styles.who}>
          <Avatar initials={initialsOf(student.name)} size={36} color="blue" />
          <T size={16} weight="heavy" color="#FFFFFF">
            {student.name}
          </T>
        </View>
      }>
      <View style={styles.cols}>
        <View style={{ flex: 1 }}>
          <Label text="Fluency shaping" right={<Pill label="Prevent stutters" color={BRAND} />} />
          <View style={{ gap: 14 }}>{FLUENCY_SHAPING_TECHNIQUES.map(technique)}</View>
        </View>
        <View style={{ flex: 1 }}>
          <Label text="Stuttering modification" right={<Pill label="Manage in moment" color="#8A6A10" />} />
          <Card style={styles.warn}>
            <Icon name="alert" size={22} color="#8A6A10" strokeWidth={2.4} />
            <T size={15} weight="bold" color="#8A6A10" style={{ flex: 1 }}>
              Recommended for ages 8+ with established self-awareness
            </T>
          </Card>
          <View style={{ gap: 14 }}>{STUTTERING_MODIFICATION_TECHNIQUES.map(technique)}</View>
        </View>
      </View>

      <Card padded style={styles.summary}>
        <T size={17} weight="bold" style={{ textAlign: 'center' }}>
          {enabled.length} technique{enabled.length === 1 ? '' : 's'} assigned
          {first ? ` · ${first.repetitions} repetitions · ${first.game}` : ''}
        </T>
        <BigButton
          label={saving ? 'Assigning…' : `Assign to ${student.name.split(' ')[0]}`}
          icon="check"
          disabled={enabled.length === 0 || saving}
          onPress={() => void assign()}
        />
      </Card>
    </Screen>
  );
}

function Stepper({
  icon,
  label,
  onPress,
  minus,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  minus?: boolean;
}) {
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

const styles = StyleSheet.create({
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
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  tech: { padding: 16 },
  techHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  expand: { marginTop: 16, paddingTop: 16, borderTopWidth: StyleSheet.hairlineWidth, gap: 10 },
  repsGame: { flexDirection: 'row', gap: 20, marginTop: 6 },
  reps: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  games: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  game: { borderRadius: 18, borderWidth: 2, paddingHorizontal: 14, paddingVertical: 10 },
  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    marginBottom: 14,
    backgroundColor: `${AMBER}26`,
  },
  summary: { marginTop: 28, gap: 14 },
});
