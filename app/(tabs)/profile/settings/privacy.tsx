import { StyleSheet, View } from 'react-native';

import { Card, Icon, IconTile, Row, Screen, Section, Segmented, T, Toggle } from '@/components/app/ui';
import { useAppTheme, WHO_SEES } from '@/constants/app-theme';
import { AppSettings, useSettings, WhoSeesKey } from '@/contexts/settings-context';

const LEVELS = ['Open', 'Open', 'Balanced', 'Balanced', 'Private', 'Private'];

function privacyScore(p: AppSettings['privacy']) {
  return (
    (p.whoSees === 'onlyme' ? 2 : p.whoSees === 'therapist' ? 1 : 0) +
    (p.showStreak ? 0 : 1) +
    (p.shareWithTherapist ? 0 : 1) +
    (p.keepNoRecordings ? 1 : 0)
  );
}

export default function PrivacyScreen() {
  const t = useAppTheme();
  const { settings, update } = useSettings();
  const p = settings.privacy;
  const set = (patch: Partial<AppSettings['privacy']>) =>
    update((s) => ({ ...s, privacy: { ...s.privacy, ...patch } }));
  const score = privacyScore(p);

  return (
    <Screen title="Privacy" subtitle="You decide who sees what." back showPending>
      <Card padded style={{ marginBottom: 24, gap: 14 }}>
        <View style={styles.levelHead}>
          <IconTile icon="eye" size={44} />
          <View>
            <T size={13} color={t.subtext}>
              Privacy level
            </T>
            <T size={20} weight="heavy">
              {LEVELS[score]}
            </T>
          </View>
        </View>
        <View style={styles.meter}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={[styles.meterSeg, { backgroundColor: i < Math.max(1, score) ? t.accent : t.track }]} />
          ))}
        </View>
      </Card>

      <Section color="blue" label="Who can see my progress">
        <Card padded style={{ gap: 12 }}>
          <Segmented
            options={(Object.keys(WHO_SEES) as WhoSeesKey[]).map((k) => ({ key: k, label: WHO_SEES[k].label }))}
            value={p.whoSees}
            onChange={(whoSees) => set({ whoSees })}
            height={84}
            render={(key, selected) => (
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Icon
                  name={key === 'grownups' ? 'users' : key === 'therapist' ? 'heart' : 'lock'}
                  size={22}
                  color={selected ? t.accent : t.subtext}
                />
                <T size={13.5} weight="bold" color={selected ? t.accent : t.subtext}>
                  {WHO_SEES[key].label}
                </T>
              </View>
            )}
          />
          <T size={13.5} color={t.subtext}>
            {WHO_SEES[p.whoSees].blurb}
          </T>
        </Card>
      </Section>

      <Section color="orange" label="Status">
        <Card>
          <Row
            icon="flame"
            title="Show my streak"
            subtitle="Others see your practice streak"
            right={<Toggle value={p.showStreak} onChange={(v) => set({ showStreak: v })} label="Show my streak" />}
          />
          <Row
            divider
            icon="chart"
            title="Share practice with my therapist"
            subtitle="Scores only — never your voice"
            right={
              <Toggle
                value={p.shareWithTherapist}
                onChange={(v) => set({ shareWithTherapist: v })}
                label="Share practice with my therapist"
              />
            }
          />
        </Card>
      </Section>

      <Section color="teal" label="Recordings">
        <Card>
          <Row
            icon="mic"
            title="Never keep recordings"
            subtitle="Fin listens, then forgets right away"
            right={
              <Toggle
                value={p.keepNoRecordings}
                onChange={(v) => set({ keepNoRecordings: v })}
                label="Never keep recordings"
              />
            }
          />
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  levelHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  meter: { flexDirection: 'row', gap: 6 },
  meterSeg: { flex: 1, height: 6, borderRadius: 3 },
});
