// Therapist → Assign: pick a student to assign homework to.

import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Avatar } from '@/components/app/grownup';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { CandyKey, useAppTheme } from '@/constants/app-theme';
import { STUDENTS } from '@/constants/therapist-data';

const COLORS: CandyKey[] = ['blue', 'purple', 'teal', 'pink', 'orange'];

export default function AssignTabScreen() {
  const t = useAppTheme();
  const router = useRouter();
  return (
    <Screen title="Assign Homework" subtitle="Choose a student to assign homework to.">
      <View style={styles.grid}>
        {STUDENTS.map((s, i) => (
          <Animated.View
            key={s.id}
            entering={FadeInDown.delay(i * 50)
              .springify()
              .damping(14)}
            style={styles.cell}>
            <Bouncy
              onPress={() => router.push(`/therapist/assign-homework/${s.id}`)}
              accessibilityLabel={`Assign to ${s.name}`}>
              <Card style={styles.card}>
                <Avatar initials={s.initials} size={62} color={COLORS[i % COLORS.length]} />
                <View style={{ flex: 1 }}>
                  <T size={21} weight="titleSoft">
                    {s.name}
                  </T>
                  <T size={15} color={t.subtext}>
                    Age {s.age} · {s.mode}
                  </T>
                </View>
                <Icon name="pencil" size={22} color={t.label} strokeWidth={2.4} />
              </Card>
            </Bouncy>
          </Animated.View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  cell: { width: '48.8%' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18 },
});
