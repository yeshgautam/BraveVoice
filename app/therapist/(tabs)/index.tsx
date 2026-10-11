// Therapist dashboard — today's numbers and the caseload. Students who need attention are flagged;
// tap a student to open their detail page.

import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, CORAL, Label, Pill, ProgressBar, StatTile } from '@/components/app/grownup';
import { Card, CircleButton, Icon, IconName, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { CandyKey, useAppTheme } from '@/constants/app-theme';
import { STUDENTS } from '@/constants/therapist-data';
import { useOnboarding } from '@/contexts/onboarding-context';

const SUMMARY: { key: string; value: string; label: string; icon: IconName; color: CandyKey }[] = [
  { key: 'students', value: '12 Students', label: 'Active this week', icon: 'users', color: 'blue' },
  { key: 'sessions', value: '8 Sessions', label: 'Completed today', icon: 'check', color: 'green' },
  { key: 'alerts', value: '3 Alerts', label: 'Need attention', icon: 'alert', color: 'orange' },
  { key: 'average', value: '94% Average', label: 'Fluency score', icon: 'chart', color: 'yellow' },
];

const AVATAR_COLORS: CandyKey[] = ['blue', 'purple', 'teal', 'pink', 'orange'];

export default function TherapistDashboardScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { resetOnboarding } = useOnboarding();

  return (
    <Screen
      title="Good morning, Dr. Johnson"
      subtitle="Here's your caseload today."
      right={
        <CircleButton
          icon="bell"
          label="Notifications"
          onPress={() => Alert.alert('Notifications', 'No new notifications right now.')}
        />
      }>
      <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.stats}>
        {SUMMARY.map((s) => (
          <StatTile key={s.key} icon={s.icon} color={s.color} value={s.value} label={s.label} />
        ))}
      </Animated.View>

      <Label text="My students" right={<Pill label={`${STUDENTS.length} on caseload`} color={BRAND} />} />
      <View style={styles.grid}>
        {STUDENTS.map((s, i) => (
          <Animated.View
            key={s.id}
            entering={FadeInDown.delay(i * 50)
              .springify()
              .damping(14)}
            style={styles.cell}>
            <Bouncy onPress={() => router.push(`/therapist/student/${s.id}`)} accessibilityLabel={s.name}>
              <Card style={[styles.student, s.needsAttention && { borderWidth: 2.5, borderColor: CORAL }]}>
                <Avatar initials={s.initials} size={58} color={AVATAR_COLORS[i % AVATAR_COLORS.length]} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.nameRow}>
                    <T size={19} weight="titleSoft">
                      {s.name}
                    </T>
                    {s.needsAttention ? <Pill label="Needs attention" color={CORAL} /> : null}
                  </View>
                  <T size={14} color={t.subtext}>
                    Age {s.age} · {s.mode} · {s.lastActive}
                  </T>
                  <View style={styles.nameRow}>
                    <ProgressBar value={s.fluencyScore} color={s.needsAttention ? CORAL : BRAND} />
                    <T size={15} weight="heavy" color={s.needsAttention ? CORAL : BRAND}>
                      {s.fluencyScore}%
                    </T>
                  </View>
                </View>
                <Bouncy
                  waitForFlip={false}
                  onPress={() => Alert.alert(s.name, 'Options menu coming soon.')}
                  accessibilityLabel={`${s.name} options`}>
                  <View style={styles.more}>
                    <Icon name="more" size={24} color={t.label} strokeWidth={3} />
                  </View>
                </Bouncy>
                <Icon name="chevron" size={22} color={t.label} strokeWidth={2.6} />
              </Card>
            </Bouncy>
          </Animated.View>
        ))}
      </View>

      <View style={styles.addRow}>
        <WavingFin size={130} routine={['wave', 'proud', 'lookAt']} />
        <View style={{ flex: 1 }}>
          <BigButton
            label="Add New Student"
            icon="plus"
            onPress={() => Alert.alert('Add New Student', 'Student invites are coming soon.')}
          />
        </View>
      </View>

      <Bouncy
        onPress={() => {
          resetOnboarding();
          router.replace('/onboarding/welcome');
        }}
        accessibilityLabel="Restart onboarding"
        style={{ alignSelf: 'center', marginTop: 20 }}>
        <T size={14} color={t.subtext}>
          Restart Onboarding (dev)
        </T>
      </Bouncy>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  cell: { width: '48.8%' },
  student: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  more: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 18 },
});
