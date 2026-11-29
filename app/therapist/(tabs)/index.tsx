// Therapist dashboard — today's numbers and the caseload. Students who need attention are flagged;
// tap a student to open their detail page.

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, Label, Pill, StatTile } from '@/components/app/grownup';
import { OptionsMenu } from '@/components/app/options-menu';
import { Card, CircleButton, Icon, IconName, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { CandyKey, useAppTheme } from '@/constants/app-theme';
import { CloudStudent, listMyStudents } from '@/lib/accounts/cloud';
import { getSession } from '@/lib/accounts/session';
import { getRosterName } from '@/lib/session-sync/database';
import { shareText } from '@/lib/actions';

const AVATAR_COLORS: CandyKey[] = ['blue', 'purple', 'teal', 'pink', 'orange'];

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || '?';

export default function TherapistDashboardScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const session = getSession();
  const account = session?.role === 'therapist' ? session.account : null;
  const [students, setStudents] = useState<CloudStudent[]>([]);

  const refresh = useCallback(async () => {
    setStudents(await listMyStudents());
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  const addStudent = useCallback(() => {
    router.push('/therapist/add-student');
  }, [router]);

  const SUMMARY: { key: string; value: string; label: string; icon: IconName; color: CandyKey }[] = [
    { key: 'students', value: `${students.length} Student${students.length === 1 ? '' : 's'}`, label: 'On your caseload', icon: 'users', color: 'blue' },
    { key: 'class', value: account?.classCode ?? '—', label: 'Your class code', icon: 'lock', color: 'green' },
    { key: 'active', value: `${students.length}`, label: 'Linked devices', icon: 'check', color: 'teal' },
  ];

  return (
    <Screen
      title={`Hi, ${account?.displayName ?? 'there'}`}
      subtitle="Here's your caseload."
      right={<CircleButton icon="plus" label="Add student" onPress={addStudent} />}>
      <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.stats}>
        {SUMMARY.map((s) => (
          <StatTile key={s.key} icon={s.icon} color={s.color} value={s.value} label={s.label} />
        ))}
      </Animated.View>

      <Label text="My students" right={<Pill label={`${students.length} linked`} color={BRAND} />} />
      {students.length === 0 ? (
        <Card style={{ padding: 22, alignItems: 'center', gap: 6 }}>
          <T size={16} weight="titleSoft">
            No students yet
          </T>
          <T size={14} color={t.subtext} style={{ textAlign: 'center' }}>
            Tap “Add New Student” to create one and get a code to share.
          </T>
        </Card>
      ) : (
        <View style={styles.grid}>
          {students.map((s, i) => {
            // The cloud has no name — show the device-only roster name if we have it, else the code.
            const roster = getRosterName(s.studentCode);
            const label = roster || s.studentCode;
            return (
              <Animated.View
                key={s.id}
                entering={FadeInDown.delay(i * 50).springify().damping(14)}
                style={styles.cell}>
                <Bouncy onPress={() => router.push(`/therapist/student/${s.id}`)} accessibilityLabel={label}>
                  <Card style={styles.student}>
                    <Avatar initials={initialsOf(label)} size={58} color={AVATAR_COLORS[i % AVATAR_COLORS.length]} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <T size={19} weight="titleSoft">
                        {label}
                      </T>
                      <T size={14} color={t.subtext}>
                        {roster ? `Code ${s.studentCode}` : 'Student code'}
                      </T>
                    </View>
                    <OptionsMenu
                      label={`${label} options`}
                      options={[
                        { label: 'Open student', icon: 'chevron', onPress: () => router.push(`/therapist/student/${s.id}`) },
                        { label: 'Share code', icon: 'copy', onPress: () => shareText(`BraveVoice code: ${s.studentCode}`, 'Student code') },
                        { label: 'Assign homework', icon: 'pencil', onPress: () => router.push(`/therapist/assign-homework/${s.id}`) },
                      ]}
                    />
                    <Icon name="chevron" size={22} color={t.label} strokeWidth={2.6} />
                  </Card>
                </Bouncy>
              </Animated.View>
            );
          })}
        </View>
      )}

      <View style={styles.addRow}>
        <WavingFin size={130} routine={['wave', 'proud', 'lookAt']} />
        <View style={{ flex: 1 }}>
          <BigButton label="Add New Student" icon="plus" onPress={addStudent} />
        </View>
      </View>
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
