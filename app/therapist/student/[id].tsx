// One student (therapist view): Overview tab with the fluency score, streak/XP, this week's
// homework, a phoneme breakdown with the AI's priority sounds, and Assign Homework. Progress and
// History tabs are coming soon (as before).

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  AMBER,
  Avatar,
  BigButton,
  BRAND,
  CORAL,
  GREEN,
  HomeworkRow,
  Label,
  Pill,
  ProgressBar,
} from '@/components/app/grownup';
import { Card, Icon, Screen, Segmented, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { getHomework, getStudent, PHONEME_BREAKDOWN, PRIORITY_PHONEMES } from '@/constants/therapist-data';

type DetailTab = 'overview' | 'progress' | 'history';

const phonemeColor = (score: number) => (score >= 80 ? GREEN : score >= 65 ? AMBER : CORAL);

export default function StudentDetailScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const student = getStudent(id ?? '');
  const homework = getHomework(id ?? '');
  const [tab, setTab] = useState<DetailTab>('overview');

  if (!student) {
    return (
      <Screen title="Student not found" back>
        <T size={18}>That student isn&apos;t on your caseload.</T>
      </Screen>
    );
  }

  return (
    <Screen title={student.name} subtitle={`Age ${student.age} · ${student.mode} · ${student.lastActive}`} back>
      <View style={{ marginBottom: 22 }}>
        <Segmented
          options={[
            { key: 'overview', label: 'Overview' },
            { key: 'progress', label: 'Progress' },
            { key: 'history', label: 'History' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab !== 'overview' ? (
        <Card padded style={styles.soon}>
          <Icon name="timer" size={34} color={t.subtext} strokeWidth={2.2} />
          <T size={18} color={t.subtext}>
            {tab === 'progress' ? 'Progress' : 'History'} view is coming soon.
          </T>
        </Card>
      ) : (
        <Animated.View entering={FadeInDown.springify().damping(14)}>
          <View style={styles.top}>
            <Card style={styles.score} tint="blue">
              <Avatar initials={student.initials} size={70} color={student.needsAttention ? 'orange' : 'blue'} />
              <T size={64} weight="fun" color={BRAND}>
                {student.fluencyScore}%
              </T>
              <T size={16} color={t.subtext}>
                Average fluency score
              </T>
              <Pill label="↑ 12% from last week" color={GREEN} />
            </Card>
            <View style={{ flex: 1, gap: 16 }}>
              <Card style={styles.stat}>
                <Icon name="flame" size={30} color="#F97316" fill />
                <View>
                  <T size={28} weight="title">
                    7 Day Streak
                  </T>
                  <T size={14} color={t.subtext}>
                    Practicing daily
                  </T>
                </View>
              </Card>
              <Card style={styles.stat}>
                <Icon name="star" size={30} color="#F5B301" />
                <View>
                  <T size={28} weight="title">
                    320 XP
                  </T>
                  <T size={14} color={t.subtext}>
                    Earned this week
                  </T>
                </View>
              </Card>
            </View>
          </View>

          <View style={styles.cols}>
            <View style={{ flex: 1 }}>
              <Label text="This week's homework" />
              <Card>
                {homework.map((h, i) => (
                  <HomeworkRow
                    key={h.key}
                    done={h.completed}
                    divider={i > 0}
                    title={`${h.strategy} · ${h.gameName}`}
                    subtitle={h.completed ? `Completed · ${h.fluencyScore}% fluency · ${h.dateLabel}` : h.dateLabel}
                  />
                ))}
              </Card>
            </View>
            <View style={{ flex: 1 }}>
              <Label text="Phoneme breakdown" />
              <Card padded style={{ gap: 14 }}>
                {PHONEME_BREAKDOWN.map((p) => (
                  <View key={p.phoneme} style={styles.phoneme}>
                    <T size={17} weight="heavy" style={{ width: 40 }}>
                      {p.phoneme}
                    </T>
                    <ProgressBar value={p.score} color={phonemeColor(p.score)} height={12} />
                    <T size={15} weight="bold" style={{ width: 46, textAlign: 'right' }}>
                      {p.score}%
                    </T>
                  </View>
                ))}
                <View style={styles.ai}>
                  <Icon name="sparkle" size={18} color={BRAND} strokeWidth={2.4} />
                  <T size={14} color={t.subtext} style={{ fontStyle: 'italic', flex: 1 }}>
                    AI identified {PRIORITY_PHONEMES.join(' and ')} as priority sounds
                  </T>
                </View>
              </Card>
            </View>
          </View>

          <View style={{ marginTop: 26 }}>
            <BigButton
              label="Assign Homework"
              icon="pencil"
              onPress={() => router.push(`/therapist/assign-homework/${student.id}`)}
            />
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  soon: { alignItems: 'center', gap: 10, paddingVertical: 50 },
  top: { flexDirection: 'row', gap: 16 },
  score: { flex: 1.2, alignItems: 'center', gap: 6, padding: 24 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  phoneme: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ai: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
});
