import { StyleSheet, View } from 'react-native';

import { Card, IconTile, Row, Screen, Section, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';

// Privacy is a GUARANTEE here, not a set of toggles: everything below is always true by design, so
// this screen states the facts plainly rather than offering switches that wouldn't change anything.
export default function PrivacyScreen() {
  const t = useAppTheme();
  return (
    <Screen title="Privacy" subtitle="Private by design — here's exactly how." back>
      <Card padded style={{ marginBottom: 24, gap: 14, alignItems: 'center' }}>
        <IconTile icon="lock" size={56} />
        <T size={22} weight="heavy" style={{ textAlign: 'center' }}>
          Your voice stays on this iPad
        </T>
        <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
          BraveVoice listens to help you practice — then forgets. Nothing you say is recorded, stored,
          or sent anywhere.
        </T>
      </Card>

      <Section color="teal" label="The promises">
        <Card>
          <Row icon="mic" title="No recordings, ever" subtitle="Fin listens in the moment, then it's gone — no audio is saved." />
          <Row divider icon="eye" title="On-device only" subtitle="Speech analysis runs right here. Your voice never leaves the iPad." />
          <Row divider icon="chart" title="Therapists see scores, not voice" subtitle="If you join a class, only practice results are shared — never audio." />
          <Row divider icon="heart" title="No ads, no tracking" subtitle="No advertising, and a child's data is never sold." />
        </Card>
      </Section>

      <View style={styles.note}>
        <T size={13} color={t.subtext} style={{ textAlign: 'center' }}>
          Full privacy policy available at bravevoice.app
        </T>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: 20, paddingHorizontal: 12 },
});
