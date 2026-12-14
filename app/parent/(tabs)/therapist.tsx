// Parent → My Therapist: who your child's therapist is (from the real student record) and the
// homework they've assigned. No mock sessions/notes — we only show what the backend actually knows.

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Avatar, BigButton, BRAND, HomeworkRow, Label, Pill } from '@/components/app/grownup';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { studentByCodeCloud } from '@/lib/accounts/cloud';
import { useChildProgress } from '@/hooks/use-child-progress';
import { useMyStudents } from '@/hooks/use-my-students';

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || '?';

export default function ParentTherapistScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { child } = useMyStudents();
  const p = useChildProgress(child?.studentCode);
  const [therapist, setTherapist] = useState<{ name: string | null; classCode: string | null }>({
    name: null,
    classCode: child?.classCode ?? null,
  });

  useEffect(() => {
    let alive = true;
    if (child?.studentCode) {
      void studentByCodeCloud(child.studentCode).then((s) => {
        if (alive && s) setTherapist({ name: s.therapistName, classCode: s.classCode });
      });
    }
    return () => {
      alive = false;
    };
  }, [child?.studentCode]);

  if (!child) {
    return (
      <Screen title="My Therapist" subtitle="Connect to your child to see their therapist.">
        <Card padded style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <T size={18} weight="titleSoft">No child linked yet</T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            Enter your child&apos;s code in Settings to connect to their therapist.
          </T>
        </Card>
      </Screen>
    );
  }

  const therapistName = therapist.name ?? 'Your child’s therapist';
  const hw = p.homework;

  return (
    <Screen title="My Therapist" subtitle="Who your child works with, and the homework they've assigned.">
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card style={styles.who} tint="teal">
          <Avatar initials={therapist.name ? initialsOf(therapist.name) : 'SLP'} size={92} color="teal" />
          <View style={{ flex: 1, gap: 6 }}>
            <T size={30} weight="title">
              {therapistName}
            </T>
            <T size={16} color={t.subtext}>
              Speech-Language Pathologist
            </T>
            {therapist.classCode ? (
              <View style={{ marginTop: 6, alignSelf: 'flex-start' }}>
                <Pill label={`Connected · class ${therapist.classCode}`} color="#0F766E" />
              </View>
            ) : null}
          </View>
        </Card>
      </Animated.View>

      <View style={{ marginBottom: 20 }}>
        <BigButton
          label={`Message ${therapist.name ?? 'therapist'}`}
          icon="message"
          onPress={() =>
            router.push(
              `/chat/${child.studentCode}?title=${encodeURIComponent(therapistName)}&subtitle=${encodeURIComponent('Care team chat')}`
            )
          }
        />
      </View>

      <Label text="Assigned homework" right={<Pill label={`${hw.length} total`} color={BRAND} />} />
      <Card>
        {hw.length === 0 ? (
          <View style={{ padding: 20, alignItems: 'center' }}>
            <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
              No homework assigned yet. When the therapist assigns practice, it shows up here.
            </T>
          </View>
        ) : (
          hw.flatMap((h, hi) =>
            h.items.map((it, idx) => (
              <HomeworkRow
                key={`${h.id}-${idx}`}
                done={!!h.completedAt}
                divider={hi + idx > 0}
                title={`${it.technique} · ${it.game}`}
                subtitle={`${it.difficulty} · ${it.repetitions} reps · assigned ${new Date(h.assignedAt).toLocaleDateString()}`}
              />
            ))
          )
        )}
      </Card>

      <Card padded style={[styles.note, { marginTop: 18 }]} tint="blue">
        <Icon name="shield" size={24} color={BRAND} strokeWidth={2.2} />
        <T size={15} color={t.subtext} style={{ flex: 1 }}>
          Only practice scores are shared with your therapist — never your child&apos;s voice, which stays on
          this device.
        </T>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 22, padding: 24, marginBottom: 20 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
