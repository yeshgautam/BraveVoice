// Archives — everything the child has finished (games and practices), newest first, in green.
// Reads the device's local session_records (every completed game/practice writes one).

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Card, Icon, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { getSessionsForStudentCode } from '@/lib/session-sync/database';
import { getOrCreateStudentCode } from '@/lib/session-sync/student-identity';

const GREEN = '#22A55B';

export default function ArchivesScreen() {
  const t = useAppTheme();
  const done = useMemo(() => getSessionsForStudentCode(getOrCreateStudentCode()), []);

  return (
    <Screen title="Archives" subtitle="Everything you've finished — great work!" back>
      {done.length === 0 ? (
        <Card padded style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>
          <WavingFin size={150} routine={['wave', 'lookAt']} />
          <T size={20} weight="titleSoft">
            Nothing finished yet
          </T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            Finish a game or a practice and it&apos;ll land here with a green check.
          </T>
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          {done.map((s, i) => (
            <Animated.View key={s.id} entering={FadeInDown.delay(i * 40).springify().damping(14)}>
              <Card style={[styles.row, { borderColor: GREEN, borderWidth: 2, backgroundColor: `${GREEN}14` }]}>
                <View style={[styles.badge, { backgroundColor: GREEN }]}>
                  <Icon name="check" size={26} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T size={19} weight="titleSoft" color={GREEN}>
                    {s.gameName}
                  </T>
                  <T size={14} color={t.subtext}>
                    {s.strategyName}
                    {s.sessionDate ? ` · ${new Date(s.sessionDate).toLocaleDateString()}` : ''}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <T size={20} weight="fun" color="#F5A524">
                    {'★'.repeat(Math.max(0, Math.min(3, s.starsEarned)))}
                  </T>
                  {s.wordsAttempted ? (
                    <T size={12} color={t.subtext}>
                      {s.wordsCorrect}/{s.wordsAttempted} words
                    </T>
                  ) : null}
                </View>
              </Card>
            </Animated.View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  badge: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
