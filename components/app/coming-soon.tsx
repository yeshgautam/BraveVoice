// Placeholder for dock tabs that are being rebuilt from the ground up.

import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassBackground } from '@/components/app/glass';
import { Card, IconName, IconTile, T } from '@/components/app/ui';
import { PLAYFUL_ROUTINE } from '@/components/characters/character';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';

export function ComingSoon({ title, icon, blurb }: { title: string; icon: IconName; blurb: string }) {
  const t = useAppTheme();
  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top']}>
        <View style={styles.column}>
          <T size={44} weight="title">
            {title}
          </T>
          <View style={styles.center}>
            <WavingFin size={260} routine={PLAYFUL_ROUTINE} />
            <Card padded style={styles.card}>
              <IconTile icon={icon} size={60} />
              <View style={{ flex: 1 }}>
                <T size={26} weight="fun" color="#7C5CF5">
                  Coming soon
                </T>
                <T size={15} color={t.subtext}>
                  {blurb}
                </T>
              </View>
            </Card>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 40, paddingTop: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 140 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, width: '100%', maxWidth: 520 },
});
