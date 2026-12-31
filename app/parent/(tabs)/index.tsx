// Parent Home — the child at a glance from REAL cloud data: profile, this week's numbers (sessions,
// stars, fluency, homework), assigned homework, and the week's practice calendar. No mock data.

import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BigButton, BRAND, CORAL, HomeworkRow, Label, Pill, StatTile } from '@/components/app/grownup';
import { Avatar } from '@/components/app/grownup';
import { Card, CircleButton, Icon, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { getSession } from '@/lib/accounts/session';
import { useChildProgress } from '@/hooks/use-child-progress';
import { useMyStudents } from '@/hooks/use-my-students';

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || '?';

function sinceLabel(iso: string | null): string {
  if (!iso) return 'No practice yet';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Practiced today';
  if (days === 1) return 'Practiced yesterday';
  return `Practiced ${days} days ago`;
}

export default function ParentHomeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const session = getSession();
  const parentName = (session?.role === 'parent' ? session.account.displayName : '') || 'there';
  const { child, loading: childLoading } = useMyStudents();
  const p = useChildProgress(child?.studentCode);

  // The current week (Sun→Sat) marked from real practice days.
  const now = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const label = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
    const status: 'practiced' | 'today' | 'upcoming' =
      i === 6 ? 'today' : p.practicedDays.has(key) ? 'practiced' : 'upcoming';
    return { key, label, status };
  });

  if (!childLoading && !child) {
    return (
      <Screen title={`Hi, ${parentName}`} subtitle="Connect to your child to see their progress.">
        <Card padded style={{ alignItems: 'center', gap: 10, paddingVertical: 32 }}>
          <WavingFin size={150} routine={['wave', 'lookAt']} />
          <T size={20} weight="titleSoft">
            No child linked yet
          </T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            Ask your child (or their therapist) to tap &ldquo;Invite a parent&rdquo; in the app. They&apos;ll
            send you a 6-character code — open Settings and enter it to connect.
          </T>
          <View style={{ marginTop: 8 }}>
            <BigButton label="Go to Settings" icon="gear" onPress={() => router.push('/parent/settings')} />
          </View>
        </Card>
      </Screen>
    );
  }

  const childName = child?.name || 'your child';
  const hw = p.homework.flatMap((h) =>
    h.items.map((it, idx) => ({
      key: `${h.id}-${idx}`,
      title: `${it.technique} · ${it.game}`,
      subtitle: `${it.difficulty} · ${it.repetitions} reps`,
      done: !!h.completedAt,
    }))
  );

  const stats = [
    { key: 'sessions', icon: 'games' as const, color: 'blue' as const, value: `${p.stats.sessionsCount}`, label: 'Sessions' },
    { key: 'stars', icon: 'star' as const, color: 'yellow' as const, value: `${p.stats.totalStars}`, label: 'Stars earned' },
    { key: 'fluency', icon: 'chart' as const, color: 'teal' as const, value: p.stats.avgFluency ? `${p.stats.avgFluency}%` : '—', label: 'Avg fluency' },
    { key: 'hw', icon: 'clipboard' as const, color: 'green' as const, value: `${p.stats.homeworkDone}/${p.stats.homeworkTotal || 0}`, label: 'Homework done' },
  ];

  return (
    <Screen title={`Hi, ${parentName}`} subtitle={`How ${childName} is doing.`}>
      {/* Child card */}
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card style={styles.child} tint="blue">
          <Avatar initials={initialsOf(childName)} size={92} color="blue" />
          <View style={{ flex: 1, gap: 6 }}>
            <T size={34} weight="title">
              {childName}
            </T>
            <View style={styles.row}>
              <Pill label={`Code ${child?.studentCode ?? '—'}`} color={BRAND} />
              <T size={14} color={t.subtext}>
                {sinceLabel(p.stats.lastActive)}
              </T>
            </View>
            <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
              <BigButton label="View Full Progress" icon="chart" onPress={() => router.push('/parent/progress')} />
            </View>
          </View>
          <WavingFin size={190} routine={['wave', 'proud', 'cheer', 'lookAt']} />
        </Card>
      </Animated.View>

      {/* This week's real numbers */}
      <Animated.View entering={FadeInDown.delay(60).springify().damping(14)} style={styles.stats}>
        {stats.map((c) => (
          <StatTile key={c.key} icon={c.icon} color={c.color} value={c.value} label={c.label} />
        ))}
      </Animated.View>

      <View style={styles.cols}>
        {/* Assigned homework (real) */}
        <View style={{ flex: 1.4 }}>
          <Label
            text="Assigned homework"
            right={<Pill label={`${p.stats.homeworkDone}/${p.stats.homeworkTotal || 0} done`} color={BRAND} />}
          />
          <Card>
            {hw.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
                  No homework assigned yet. Your child&apos;s therapist can assign practice from their app.
                </T>
              </View>
            ) : (
              hw.slice(0, 6).map((h, i) => (
                <HomeworkRow key={h.key} done={h.done} divider={i > 0} title={h.title} subtitle={h.subtitle} />
              ))
            )}
          </Card>
        </View>

        {/* This week at a glance (real practice days) */}
        <View style={{ flex: 1 }}>
          <Label text="This week at a glance" />
          <Card style={styles.week}>
            {week.map((d) => (
              <View key={d.key} style={styles.day}>
                <View
                  style={[
                    styles.dayDot,
                    d.status === 'practiced' && { backgroundColor: BRAND },
                    d.status === 'today' && { borderWidth: 3, borderColor: CORAL, backgroundColor: t.cardSolid },
                    d.status === 'upcoming' && { backgroundColor: t.track },
                  ]}>
                  {d.status === 'practiced' ? <Icon name="check" size={18} color="#FFFFFF" strokeWidth={3} /> : null}
                </View>
                <T size={13} weight="bold" color={d.status === 'today' ? CORAL : t.subtext}>
                  {d.label}
                </T>
              </View>
            ))}
          </Card>
          <Card style={styles.legend} padded>
            <LegendDot color={BRAND} label="Practiced" />
            <LegendDot color={CORAL} label="Today" ring />
            <LegendDot color={t.track} label="No practice" />
          </Card>
        </View>
      </View>
    </Screen>
  );
}

function LegendDot({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  const t = useAppTheme();
  return (
    <View style={styles.row}>
      <View
        style={[
          { width: 16, height: 16, borderRadius: 8 },
          ring ? { borderWidth: 3, borderColor: color } : { backgroundColor: color },
        ]}
      />
      <T size={14} color={t.subtext}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  child: { flexDirection: 'row', alignItems: 'center', gap: 22, padding: 24, paddingRight: 8, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  stats: { flexDirection: 'row', gap: 16, marginTop: 18 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start', marginTop: 4 },
  week: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 22, paddingHorizontal: 18 },
  day: { alignItems: 'center', gap: 8 },
  dayDot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  legend: { marginTop: 14, flexDirection: 'row', justifyContent: 'space-around' },
});
