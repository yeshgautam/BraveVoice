// Kid "Assign" tab — the practice list the therapist assigned. Each card launches the real game.
// Homework comes from the cloud via HomeworkProvider (keyed by the signed-in student's code).

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { ProgressBar } from '@/components/app/grownup';
import { Bouncy } from '@/components/app/glass';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { GAME_BY_ID } from '@/constants/games';
import { useHomework } from '@/contexts/homework-context';
import { useOnboarding } from '@/contexts/onboarding-context';
import { Strategy, useStrategy } from '@/contexts/strategy-context';
import { getSession } from '@/lib/accounts/session';
import { setActiveWords } from '@/lib/game-words';
import { HomeworkChallenge } from '@/lib/session-sync/types';

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Map an assigned strategy's display name to the in-game strategy key (to lock it).
const STRATEGY_BY_NAME: Record<string, Strategy> = {
  'Easy Onset': 'easyOnset',
  'Slow Speech': 'slowSpeech',
  'Stretchy Speech': 'stretchySpeech',
  'Light Contact': 'lightContact',
  Cancellations: 'cancellation',
  Cancellation: 'cancellation',
};

export default function AssignScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { challenges, loading, refresh } = useHomework();
  const { therapistName } = useOnboarding();
  const { lockStrategy, clearLock } = useStrategy();
  const session = getSession();
  const studentCode = session?.role === 'child' ? session.student?.studentCode ?? '' : '';

  const openChat = () =>
    router.push(
      `/chat/${studentCode}?title=${encodeURIComponent(therapistName || 'My therapist')}&subtitle=${encodeURIComponent('Talk to your care team')}`
    );

  // Re-pull on focus — the provider loads at launch before the student has signed in.
  useFocusEffect(useCallback(() => void refresh(), [refresh]));

  const play = (c: HomeworkChallenge) => {
    // Lock the assigned strategy so the child can't change it in-game ('Child's choice' frees it).
    const key = STRATEGY_BY_NAME[c.strategy];
    if (key) lockStrategy(key);
    else clearLock();
    // Use the assigned words (sound bank / custom) in every game; null = the game's default words.
    setActiveWords(c.words && c.words.length ? c.words : null);

    if (c.game === 'Practice') {
      router.push('/practice-session');
    } else if (c.game === 'Any') {
      Alert.alert('How do you want to practice?', undefined, [
        { text: 'Play a game', onPress: () => router.push('/games') },
        { text: 'Practice', onPress: () => router.push('/practice-session') },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      const id = slug(c.game);
      if (GAME_BY_ID[id]) {
        // assigned=1 + grade locks the grade mode (self/fin) unless the therapist chose 'choice'.
        router.push({ pathname: '/game-setup/[id]', params: { id, assigned: '1', grade: c.grading ?? '' } });
      } else {
        router.push('/games');
      }
    }
  };

  return (
    <Screen
      title="My practice list"
      subtitle={therapistName ? `Homework from ${therapistName}` : 'Homework from your therapist'}>
      {studentCode ? (
        <View style={{ marginBottom: 14 }}>
          <Bouncy onPress={openChat} accessibilityLabel="Message your therapist">
            <Card style={styles.row}>
              <View style={[styles.badge, { backgroundColor: t.accentSoft }]}>
                <Icon name="message" size={26} color={t.accent} strokeWidth={2.6} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <T size={20} weight="titleSoft">Message your therapist</T>
                <T size={14} color={t.subtext}>Ask a question or say hello</T>
              </View>
              <Icon name="chevron" size={24} color={t.label} strokeWidth={2.6} />
            </Card>
          </Bouncy>
        </View>
      ) : null}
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
                <Bouncy onPress={() => play(c)} accessibilityLabel={`Play ${c.game}`}>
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

      {/* Finished games & practices live in Archives */}
      <View style={{ marginTop: 24 }}>
        <Bouncy onPress={() => router.push('/archives')} accessibilityLabel="Archives">
          <View style={styles.archiveBtn}>
            <Icon name="trophy" size={26} color="#FFFFFF" strokeWidth={2.6} />
            <T size={21} weight="title" color="#FFFFFF">
              Archives
            </T>
          </View>
        </Bouncy>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  badge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  archiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#7C5CF5',
    borderRadius: 24,
    paddingVertical: 20,
    shadowColor: '#7C5CF5',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
});

