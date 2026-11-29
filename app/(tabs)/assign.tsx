// Kid "Assign" tab — the practice list the therapist assigned. Each card launches the real game.
// Homework comes from the cloud via HomeworkProvider (keyed by the signed-in student's code).

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ProgressBar } from '@/components/app/grownup';
import { Bouncy } from '@/components/app/glass';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { GAME_BY_ID } from '@/constants/games';
import { useHomework } from '@/contexts/homework-context';
import { useOnboarding } from '@/contexts/onboarding-context';

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export default function AssignScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { challenges, loading, refresh } = useHomework();
  const { therapistName } = useOnboarding();

  // Re-pull on focus — the provider loads at launch before the student has signed in.
  useFocusEffect(useCallback(() => void refresh(), [refresh]));

  const play = (gameName: string) => {
    const id = slug(gameName);
    if (GAME_BY_ID[id]) router.push(`/game-setup/${id}`);
    else router.push('/games');
  };

  return (
    <Screen
      title="My practice list"
      subtitle={therapistName ? `Homework from ${therapistName}` : 'Homework from your therapist'}>
      {loading ? (
        <Card padded>
          <T size={16} color={t.subtext}>Loading your practice list…</T>
        </Card>
      ) : challenges.length === 0 ? (
        <Card padded style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>
          <WavingFin size={150} routine={['wave', 'lookAt']} />
          <T size={20} weight="titleSoft">No homework right now</T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            When your therapist assigns practice, it&apos;ll show up here. Until then, play any game you like!
          </T>
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          {challenges.map((c, i) => {
            const done = c.status === 'completed' || c.progress >= 1;
            return (
              <Animated.View key={`${c.game}-${c.strategy}-${i}`} entering={FadeInDown.delay(i * 50).springify().damping(14)}>
                <Bouncy onPress={() => play(c.game)} accessibilityLabel={`Play ${c.game}`}>
                  <Card style={styles.row}>
                    <View style={[styles.badge, { backgroundColor: done ? '#22A55B' : t.accentSoft }]}>
                      <Icon name={done ? 'check' : 'games'} size={26} color={done ? '#FFFFFF' : t.accent} strokeWidth={2.6} />
                    </View>
                    <View style={{ flex: 1, gap: 6 }}>
                      <T size={20} weight="titleSoft">{c.game}</T>
                      <T size={14} color={t.subtext}>{c.strategy}</T>
                      <ProgressBar value={Math.round(c.progress * 100)} color={done ? '#22A55B' : t.accent} />
                    </View>
                    <Icon name="chevron" size={24} color={t.label} strokeWidth={2.6} />
                  </Card>
                </Bouncy>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  badge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
