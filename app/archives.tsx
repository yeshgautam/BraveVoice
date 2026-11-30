// Archives — the kid's finished homework. Each completed game lands here in green. Read from the
// device's local homework_completions (status 'completed').

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Card, Icon, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { listHomeworkCompletions } from '@/lib/session-sync/database';
import { getClassCode, getOrCreateStudentCode } from '@/lib/session-sync/student-identity';

const GREEN = '#22A55B';

export default function ArchivesScreen() {
  const t = useAppTheme();
  const done = useMemo(() => {
    const code = getOrCreateStudentCode();
    const cls = getClassCode();
    if (!code || !cls) return [];
    return listHomeworkCompletions(code, cls).filter((h) => h.status === 'completed');
  }, []);

  return (
    <Screen title="Archives" subtitle="Everything you've finished — great work!" back>
      {done.length === 0 ? (
        <Card padded style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>
          <WavingFin size={150} routine={['wave', 'lookAt']} />
          <T size={20} weight="titleSoft">
            Nothing finished yet
          </T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            Finish a homework game and it&apos;ll land here with a green check.
          </T>
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          {done.map((h, i) => (
            <Animated.View key={h.id} entering={FadeInDown.delay(i * 50).springify().damping(14)}>
              <Card style={[styles.row, { borderColor: GREEN, borderWidth: 2, backgroundColor: `${GREEN}14` }]}>
                <View style={[styles.badge, { backgroundColor: GREEN }]}>
                  <Icon name="check" size={26} color="#FFFFFF" strokeWidth={2.8} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T size={19} weight="titleSoft" color={GREEN}>
                    {h.gameName}
                  </T>
                  <T size={14} color={t.subtext}>
                    {h.strategyName}
                    {h.completedDate ? ` · ${new Date(h.completedDate).toLocaleDateString()}` : ''}
                  </T>
                </View>
                <Icon name="trophy" size={24} color={GREEN} strokeWidth={2.4} />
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
