// "Your experience" — every setting together, plus the pending changes (old → new) to Save or
// Discard. The pending bar's Review button lands here.

import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Icon, Row, Screen, Section, T } from '@/components/app/ui';
import { ACCENTS, DESIGNS, LANGUAGES, TEXT_SIZES, UI_STYLES, useAppTheme, WHO_SEES } from '@/constants/app-theme';
import {
  AccentKey,
  LanguageKey,
  SettingChange,
  TextSizeKey,
  DesignKey,
  UiStyleKey,
  useSettings,
  WhoSeesKey,
} from '@/contexts/settings-context';

const LABELS: Record<string, string> = {
  dark: 'Theme',
  accent: 'Theme color',
  textSize: 'Text size',
  uiStyle: 'UI style',
  design: 'UI design',
  language: 'Language',
  'notifications.push': 'Push notifications',
  'notifications.practiceReminders': 'Practice reminders',
  'notifications.streakAlerts': 'Streak alerts',
  'notifications.newGames': 'New games',
  'notifications.finVoice': "Fin's voice",
  'notifications.soundEffects': 'Sound effects',
  'notifications.haptics': 'Haptics',
  'privacy.whoSees': 'Who sees my progress',
  'privacy.showStreak': 'Show my streak',
  'privacy.shareWithTherapist': 'Share with therapist',
  'privacy.keepNoRecordings': 'Never keep recordings',
  'security.grownUpLock': 'Grown-up lock',
  'security.lockAfterIdle': 'Lock when idle',
};

function describe(path: string, v: unknown): string {
  if (path === 'dark') return v ? 'Dark' : 'Light';
  if (path === 'accent') return ACCENTS[v as AccentKey].name;
  if (path === 'textSize') return TEXT_SIZES[v as TextSizeKey].name;
  if (path === 'uiStyle') return UI_STYLES[v as UiStyleKey].name;
  if (path === 'design') return DESIGNS[v as DesignKey].name;
  if (path === 'language') return LANGUAGES[v as LanguageKey].native;
  if (path === 'privacy.whoSees') return WHO_SEES[v as WhoSeesKey].label;
  return v ? 'On' : 'Off';
}

export default function ExperienceScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { settings, changes, save, discard } = useSettings();

  return (
    <Screen title="Your experience" subtitle="See it all together before saving." back>
      <Section
        label={
          changes.length
            ? `${changes.length} pending ${changes.length === 1 ? 'change' : 'changes'}`
            : 'Pending changes'
        }>
        <Card>
          {changes.length === 0 ? (
            <Row icon="check" title="Everything's saved" subtitle="Change something in Settings to review it here" />
          ) : (
            changes.map((c: SettingChange, i) => (
              <View
                key={c.path}
                style={[
                  styles.change,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                ]}>
                <T size={16} weight="bold" style={{ flex: 1 }}>
                  {LABELS[c.path] ?? c.path}
                </T>
                <T size={14} color={t.subtext}>
                  {describe(c.path, c.from)}
                </T>
                <Icon name="chevron" size={16} color={t.label} />
                <T size={14} weight="heavy" color={t.accent}>
                  {describe(c.path, c.to)}
                </T>
              </View>
            ))
          )}
        </Card>
      </Section>

      <Section color="teal" label="Your setup">
        <Card>
          <Row
            icon={settings.dark ? 'moon' : 'sun'}
            title="Look"
            subtitle={`${settings.dark ? 'Dark' : 'Light'} · ${ACCENTS[settings.accent].name} · ${TEXT_SIZES[settings.textSize].name} text · ${DESIGNS[settings.design].name}`}
          />
          <Row divider icon="language" title="Language" subtitle={LANGUAGES[settings.language].native} />
          <Row divider icon="bell" title="Notifications" subtitle={settings.notifications.push ? 'On' : 'Off'} />
          <Row divider icon="globe" title="Privacy" subtitle={WHO_SEES[settings.privacy.whoSees].summary} />
          <Row
            divider
            icon="shield"
            title="Security"
            subtitle={settings.security.grownUpLock ? 'Grown-up lock on' : 'Basic protection'}
          />
        </Card>
      </Section>

      {changes.length ? (
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              discard();
              router.back();
            }}
            style={({ pressed }) => [
              styles.btn,
              { borderColor: t.border, backgroundColor: t.card, borderRadius: Math.max(10, t.radius) },
              pressed && { opacity: 0.7 },
            ]}>
            <T weight="heavy" color={t.subtext}>
              Discard
            </T>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              save();
              router.back();
            }}
            style={({ pressed }) => [
              styles.btn,
              { borderColor: t.accent, backgroundColor: t.accent, borderRadius: Math.max(10, t.radius) },
              pressed && { opacity: 0.8 },
            ]}>
            <T weight="heavy" color="#FFFFFF">
              Save {changes.length} {changes.length === 1 ? 'change' : 'changes'}
            </T>
          </Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  change: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 16, paddingHorizontal: 18 },
  actions: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, alignItems: 'center', paddingVertical: 16, borderWidth: 1.5 },
});
