// One student (therapist view): Overview, Progress (per-strategy) and History tabs — all driven by
// the student's real completed-game sessions on this device.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Avatar, BigButton, BRAND, GREEN, Label, ProgressBar } from '@/components/app/grownup';
import { Card, Icon, Screen, Segmented, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { CloudSession, CloudStudent, createParentInviteCloud, getStudentByIdCloud, studentSessionsCloud } from '@/lib/accounts/cloud';

type DetailTab = 'overview' | 'progress' | 'history';

const fmtDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
};

export default function StudentDetailScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [student, setStudent] = useState<CloudStudent | null>(null);
  const [sessions, setSessions] = useState<CloudSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<DetailTab>('overview');

  useEffect(() => {
    let alive = true;
    (async () => {
      const stu = id ? await getStudentByIdCloud(id) : null;
      if (!alive) return;
      setStudent(stu);
      setSessions(stu ? await studentSessionsCloud(stu.studentCode) : []);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  const stats = useMemo(() => {
    if (!sessions.length) return { count: 0, avg: 0, stars: 0 };
    const avg = Math.round(sessions.reduce((n, s) => n + s.fluencyScore, 0) / sessions.length);
    const stars = sessions.reduce((n, s) => n + s.starsEarned, 0);
    return { count: sessions.length, avg, stars };
  }, [sessions]);

  // Per-strategy averages for the Progress tab.
  const byStrategy = useMemo(() => {
    const map = new Map<string, { sum: number; n: number }>();
    sessions.forEach((s) => {
      const cur = map.get(s.strategyName) ?? { sum: 0, n: 0 };
      cur.sum += s.fluencyScore;
      cur.n += 1;
      map.set(s.strategyName, cur);
    });
    return [...map.entries()].map(([name, v]) => ({ name, pct: Math.round(v.sum / v.n), n: v.n }));
  }, [sessions]);

  // What they're struggling with: the most common disfluency type + their weakest strategy.
  const struggles = useMemo(() => {
    const totals = sessions.reduce(
      (a, s) => ({
        blocks: a.blocks + s.stutter.blocks,
        repetitions: a.repetitions + s.stutter.repetitions,
        prolongations: a.prolongations + s.stutter.prolongations,
      }),
      { blocks: 0, repetitions: 0, prolongations: 0 }
    );
    const types: [string, number][] = [
      ['Blocks', totals.blocks],
      ['Repetitions', totals.repetitions],
      ['Prolongations', totals.prolongations],
    ];
    const topType = [...types].sort((a, b) => b[1] - a[1])[0];
    const weakest = byStrategy.length ? [...byStrategy].sort((a, b) => a.pct - b.pct)[0] : null;
    return { totals, topType, weakest, any: totals.blocks + totals.repetitions + totals.prolongations > 0 };
  }, [sessions, byStrategy]);

  if (loading) {
    return (
      <Screen title="Loading…" back>
        <T size={16} color={t.subtext}>
          Loading progress…
        </T>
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

  // Mint a one-time parent-invite code for this student and open the share sheet, so a parent can
  // link without ever being handed the child's permanent sign-in code.
  const inviteParent = () => {
    if (!student) return;
    void (async () => {
      const invite = await createParentInviteCloud(student.studentCode);
      if (!invite) {
        Alert.alert('Could not create code', 'Something went wrong. Please try again.');
        return;
      }
      const who = student.name || 'this student';
      const msg = `Follow ${who}'s BraveVoice progress. Open BraveVoice → Parent → Settings → Link child, and enter this code:\n\n${invite.code}\n\nIt works once and expires in 20 minutes.`;
      Alert.alert(
        'Parent invite code',
        `Share this with the parent:\n\n${invite.code}\n\nIt works once and expires in 20 minutes.`,
        [
          { text: 'Share', onPress: () => void Share.share({ message: msg }) },
          { text: 'Done', style: 'cancel' },
        ]
      );
    })();
  };

  const Empty = ({ text }: { text: string }) => (
    <Card padded style={styles.empty}>
      <T size={30}>🌱</T>
      <T size={16} color={t.subtext} style={{ textAlign: 'center' }}>
        {text}
      </T>
    </Card>
  );

  return (
    <Screen
      title={student.name || student.studentCode}
      subtitle={`Code ${student.studentCode}`}
      back>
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

      {tab === 'overview' ? (
        <Animated.View entering={FadeInDown.springify().damping(14)}>
          <View style={styles.top}>
            <Card style={styles.score} tint="blue">
              <Avatar initials={(student.name || student.studentCode).slice(0, 2).toUpperCase()} size={70} color="blue" />
              <T size={64} weight="fun" color={BRAND}>
                {stats.count ? `${stats.avg}%` : '—'}
              </T>
              <T size={16} color={t.subtext}>
                Average fluency score
              </T>
            </Card>
            <View style={{ flex: 1, gap: 16 }}>
              <Card style={styles.stat}>
                <Icon name="games" size={30} color={BRAND} />
                <View>
                  <T size={28} weight="title">
                    {stats.count}
                  </T>
                  <T size={14} color={t.subtext}>
                    Games completed
                  </T>
                </View>
              </Card>
              <Card style={styles.stat}>
                <Icon name="star" size={30} color="#F5B301" />
                <View>
                  <T size={28} weight="title">
                    {stats.stars}
                  </T>
                  <T size={14} color={t.subtext}>
                    Stars earned
                  </T>
                </View>
              </Card>
            </View>
          </View>

          <View style={{ marginTop: 22 }}>
            <Label text="Recent activity" />
            {sessions.length ? (
              <Card>
                {sessions.slice(0, 6).map((s, i) => (
                  <View
                    key={s.id}
                    style={[styles.histRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }]}>
                    <View style={{ flex: 1 }}>
                      <T size={16} weight="bold">
                        {s.gameName}
                      </T>
                      <T size={13} color={t.subtext}>
                        {s.strategyName} · {fmtDate(s.sessionDate)}
                      </T>
                    </View>
                    <T size={16} weight="heavy" color={GREEN}>
                      {Math.round(s.fluencyScore)}%
                    </T>
                  </View>
                ))}
              </Card>
            ) : (
              <Empty text="No sessions yet. Share their code so they can sign in and practice!" />
            )}
          </View>

          <View style={{ marginTop: 26, gap: 12 }}>
            <BigButton label="Assign Homework" icon="pencil" onPress={() => router.push(`/therapist/assign-homework/${student.id}`)} />
            <BigButton
              label="Message"
              icon="message"
              variant="outline"
              onPress={() =>
                router.push(
                  `/chat/${student.studentCode}?title=${encodeURIComponent(student.name || 'Student')}&subtitle=${encodeURIComponent('Care team chat')}`
                )
              }
            />
            <BigButton label="Invite Parent" icon="person" variant="outline" onPress={inviteParent} />
          </View>
        </Animated.View>
      ) : tab === 'progress' ? (
        <Animated.View entering={FadeInDown.springify().damping(14)}>
          <Label text="Focus areas" />
          {sessions.length ? (
            <Card padded style={{ gap: 12, marginBottom: 22 }}>
              {struggles.weakest ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name="chart" size={22} color={BRAND} />
                  <T size={16} weight="bold" style={{ flex: 1 }}>
                    Weakest strategy: {struggles.weakest.name}
                  </T>
                  <T size={15} weight="heavy" color={t.subtext}>
                    {struggles.weakest.pct}%
                  </T>
                </View>
              ) : null}
              {struggles.any ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Icon name="alert" size={22} color="#E8724A" />
                  <T size={16} weight="bold" style={{ flex: 1 }}>
                    Most common disfluency: {struggles.topType[0]}
                  </T>
                </View>
              ) : null}
              <T size={13.5} color={t.subtext}>
                Blocks {struggles.totals.blocks} · Repetitions {struggles.totals.repetitions} · Prolongations{' '}
                {struggles.totals.prolongations}
              </T>
            </Card>
          ) : (
            <Empty text="No practice yet — focus areas appear here as they play." />
          )}

          <Label text="Fluency by strategy" />
          {byStrategy.length ? (
            <Card padded style={{ gap: 16 }}>
              {byStrategy.map((s) => (
                <View key={s.name} style={{ gap: 7 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T size={16} weight="bold">
                      {s.name}
                    </T>
                    <T size={14} weight="heavy" color={t.subtext}>
                      {s.pct}% · {s.n} game{s.n === 1 ? '' : 's'}
                    </T>
                  </View>
                  <ProgressBar value={s.pct} />
                </View>
              ))}
            </Card>
          ) : (
            <Empty text="No practice data yet — it'll appear here as they play." />
          )}
        </Animated.View>
      ) : (
        <Animated.View entering={FadeInDown.springify().damping(14)}>
          <Label text={`All sessions (${sessions.length})`} />
          {sessions.length ? (
            <Card>
              {sessions.map((s, i) => (
                <View
                  key={s.id}
                  style={[styles.histRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border }]}>
                  <View style={{ flex: 1 }}>
                    <T size={16} weight="bold">
                      {s.gameName}
                    </T>
                    <T size={13} color={t.subtext}>
                      {s.strategyName} · {s.wordsCorrect}/{s.wordsAttempted} words · {fmtDate(s.sessionDate)}
                    </T>
                  </View>
                  <T size={16} weight="heavy" color={GREEN}>
                    {Math.round(s.fluencyScore)}%
                  </T>
                </View>
              ))}
            </Card>
          ) : (
            <Empty text="No sessions yet." />
          )}
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  top: { flexDirection: 'row', gap: 16 },
  score: { flex: 1.2, alignItems: 'center', gap: 6, padding: 24 },
  stat: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14 },
});
