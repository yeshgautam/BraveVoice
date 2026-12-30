// Therapist Reports — REAL data computed from the therapist's linked students and their cloud
// sessions (no mock data). Shows the range's totals, class fluency over the last 7 days, average
// fluency per strategy, students needing attention, and a shareable export. Child names come from
// the therapist's device-only roster (the cloud never stores a child's name) and fall back to code.

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { shareText } from '@/lib/actions';
import { AMBER, BigButton, CORAL, Label, LineChart, Pill, ProgressBar, StatTile } from '@/components/app/grownup';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import { CloudSession, CloudStudent, listMyStudents, studentSessionsCloud } from '@/lib/accounts/cloud';
import { getRosterName } from '@/lib/session-sync/database';

const STRATEGIES: { name: string; color: CandyKey }[] = [
  { name: 'Easy Onset', color: 'teal' },
  { name: 'Stretchy Speech', color: 'orange' },
  { name: 'Slow Speech', color: 'green' },
  { name: 'Light Contact', color: 'pink' },
  { name: 'Cancellation', color: 'purple' },
];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = 86400000;

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((n, x) => n + x, 0) / xs.length) : 0);
const tier = (score: number): 'alert' | 'warning' | null => (score < 50 ? 'alert' : score < 70 ? 'warning' : null);
function relDate(iso: string | null): string {
  if (!iso) return 'No activity yet';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  return days <= 0 ? 'Active today' : days === 1 ? 'Active yesterday' : `Last active ${days}d ago`;
}

export default function TherapistReportsScreen() {
  const t = useAppTheme();
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, 1180) - 80 - 48;
  const [range, setRange] = useState('This week');
  const [students, setStudents] = useState<CloudStudent[]>([]);
  const [byCode, setByCode] = useState<Record<string, CloudSession[]>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const studs = await listMyStudents();
    setStudents(studs);
    const entries = await Promise.all(
      studs.map(async (s) => [s.studentCode, await studentSessionsCloud(s.studentCode)] as const)
    );
    setByCode(Object.fromEntries(entries));
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  const cutoff = range === 'This week' ? Date.now() - 7 * DAY : range === 'This month' ? Date.now() - 30 * DAY : 0;
  const inRange = (iso: string) => !cutoff || new Date(iso).getTime() >= cutoff;
  const allSessions = students.flatMap((s) => (byCode[s.studentCode] ?? []).filter((x) => inRange(x.sessionDate)));

  // Summary tiles
  const totalSessions = allSessions.length;
  const avgFluency = avg(allSessions.filter((s) => s.fluencyScore > 0).map((s) => s.fluencyScore));
  const stratCounts = new Map<string, number>();
  allSessions.forEach((s) => s.strategyName && stratCounts.set(s.strategyName, (stratCounts.get(s.strategyName) ?? 0) + 1));
  const mostPracticed = [...stratCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';

  // Class fluency over the last 7 days (average of each day's scored sessions)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const scores = students
      .flatMap((s) => byCode[s.studentCode] ?? [])
      .filter((x) => x.fluencyScore > 0 && x.sessionDate.slice(0, 10) === key)
      .map((x) => x.fluencyScore);
    return { label: DOW[d.getDay()], value: avg(scores) };
  });

  // Strategy performance = average fluency per strategy across the range
  const strategyPerf = STRATEGIES.map((st) => ({
    ...st,
    score: avg(allSessions.filter((s) => s.strategyName === st.name && s.fluencyScore > 0).map((s) => s.fluencyScore)),
  }));

  // Students needing attention (only those WITH scored sessions in range)
  const attention = students
    .map((s) => {
      const mine = (byCode[s.studentCode] ?? []).filter((x) => inRange(x.sessionDate));
      const scored = mine.filter((x) => x.fluencyScore > 0).map((x) => x.fluencyScore);
      const score = avg(scored);
      return {
        code: s.studentCode,
        name: getRosterName(s.studentCode) || s.studentCode,
        score,
        last: mine[0]?.sessionDate ?? null,
        tier: scored.length ? tier(score) : null,
      };
    })
    .filter((s) => s.tier);

  const summary = [
    { key: 'sessions', value: `${totalSessions}`, label: 'Total Sessions', icon: 'calendar' as const, color: 'blue' as CandyKey },
    { key: 'fluency', value: avgFluency ? `${avgFluency}%` : '—', label: 'Average Fluency', icon: 'chart' as const, color: 'green' as CandyKey },
    { key: 'strategy', value: mostPracticed, label: 'Most Practiced', icon: 'sun' as const, color: 'teal' as CandyKey },
  ];

  const pickRange = () =>
    Alert.alert('Date range', 'Choose a range', [
      { text: 'This week', onPress: () => setRange('This week') },
      { text: 'This month', onPress: () => setRange('This month') },
      { text: 'All time', onPress: () => setRange('All time') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const exportReport = () =>
    shareText(
      `BraveVoice caseload report (${range})\n` +
        `Students: ${students.length}\n` +
        summary.map((s) => `${s.label}: ${s.value}`).join('\n') +
        (attention.length ? `\nNeeding attention: ${attention.map((a) => `${a.name} (${a.score}%)`).join(', ')}` : ''),
      'Export report'
    );

  return (
    <Screen
      title="Reports"
      subtitle="How your caseload is doing."
      right={
        <Bouncy onPress={pickRange} accessibilityLabel="Date range">
          <Card style={styles.range}>
            <Icon name="calendar" size={18} color={t.text} strokeWidth={2.2} />
            <T size={15} weight="bold">
              {range}
            </T>
            <Icon name="chevron" size={16} color={t.label} strokeWidth={2.6} />
          </Card>
        </Bouncy>
      }>
      {loading ? (
        <Card padded style={{ alignItems: 'center', paddingVertical: 40 }}>
          <ActivityIndicator color={t.subtext} />
          <T size={15} color={t.subtext} style={{ marginTop: 12 }}>
            Loading your caseload…
          </T>
        </Card>
      ) : students.length === 0 ? (
        <Card padded style={{ alignItems: 'center', gap: 8, paddingVertical: 36 }}>
          <Icon name="users" size={34} color={t.subtext} strokeWidth={2.2} />
          <T size={19} weight="titleSoft">No students yet</T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            Add students to your caseload and their practice will show up here.
          </T>
        </Card>
      ) : (
        <>
          <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.stats}>
            {summary.map((s) => (
              <StatTile key={s.key} icon={s.icon} color={s.color} value={s.value} label={s.label} />
            ))}
          </Animated.View>

          <Label text="Class fluency over time" />
          <Card padded>
            {totalSessions === 0 ? (
              <T size={15} color={t.subtext} style={{ textAlign: 'center', paddingVertical: 20 }}>
                No sessions in this range yet.
              </T>
            ) : (
              <LineChart
                width={chartW}
                values={days.map((d) => d.value)}
                target={80}
                labels={days.map((d) => d.label)}
                seriesLabel="Class Average"
              />
            )}
          </Card>

          <View style={styles.cols}>
            <View style={{ flex: 1.2 }}>
              <Label text="Strategy performance" />
              <Card padded style={{ gap: 16 }}>
                {strategyPerf.map((s) => {
                  const c = CANDY[s.color][1];
                  return (
                    <View key={s.name} style={styles.bar}>
                      <T size={16} weight="bold" style={{ width: 150 }}>
                        {s.name}
                      </T>
                      <ProgressBar value={s.score} color={c} height={14} />
                      <T size={16} weight="heavy" color={s.score ? c : t.subtext} style={{ width: 50, textAlign: 'right' }}>
                        {s.score ? `${s.score}%` : '—'}
                      </T>
                    </View>
                  );
                })}
              </Card>
            </View>
            <View style={{ flex: 1 }}>
              <Label text="Students needing attention" />
              {attention.length === 0 ? (
                <Card padded style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}>
                  <Icon name="check" size={26} color="#22A55B" strokeWidth={2.8} />
                  <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
                    Everyone&apos;s on track — no alerts.
                  </T>
                </Card>
              ) : (
                <View style={{ gap: 12 }}>
                  {attention.map((s) => (
                    <Card
                      key={s.code}
                      style={[styles.attn, { borderLeftWidth: 6, borderLeftColor: s.tier === 'alert' ? CORAL : AMBER }]}>
                      <View style={{ flex: 1 }}>
                        <T size={18} weight="titleSoft">
                          {s.name}
                        </T>
                        <T size={14} color={t.subtext}>
                          {s.score}% fluency · {relDate(s.last)}
                        </T>
                      </View>
                      <Pill
                        label={s.tier === 'alert' ? 'Alert' : 'Warning'}
                        color={s.tier === 'alert' ? CORAL : '#B7791F'}
                        solid
                      />
                    </Card>
                  ))}
                </View>
              )}
            </View>
          </View>

          <View style={{ marginTop: 26 }}>
            <BigButton label="Export Report" icon="share" variant="outline" onPress={exportReport} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  range: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 52, borderRadius: 26 },
  stats: { flexDirection: 'row', gap: 16 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  attn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
});
