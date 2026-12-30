import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

import { Card, DayNightSwitch, IconTile, Row, Screen, Section, T, Toggle } from '@/components/app/ui';
import { ACCENTS, DESIGNS, LANGUAGES, TEXT_SIZES, useAppTheme, WHO_SEES } from '@/constants/app-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { useSettings } from '@/contexts/settings-context';
import { setStudentNicknameCloud } from '@/lib/accounts/cloud';
import { currentStudentCode, signOut } from '@/lib/accounts/session';
import { isMicDebugEnabled, onMicDebugToggle, setMicDebugEnabled } from '@/lib/brave-mic';

export default function SettingsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { settings, update } = useSettings();
  const { resetOnboarding, username, setUsername } = useOnboarding();
  const n = settings.notifications;

  // Change the name Fin greets you with on Home (first picked on code sign-in).
  const changeNickname = () =>
    Alert.prompt(
      'Your nickname',
      'This is the name Fin calls you on your home screen. No real names!',
      (v) => {
        const name = (v || '').trim();
        if (name) {
          setUsername(name);
          // Keep the therapist/parent view in sync — they see this nickname, never a real name.
          void setStudentNicknameCloud(currentStudentCode(), name);
        }
      },
      'plain-text',
      username.trim()
    );
  const alertsOn = [n.practiceReminders && 'Reminders', n.streakAlerts && 'Streaks', n.newGames && 'New games'].filter(
    Boolean
  );

  return (
    <Screen title="Settings" subtitle="Make the app feel like yours." back showPending>
      <Card style={{ marginBottom: 24 }}>
        <Row
          icon={settings.dark ? 'moon' : 'sun'}
          title={settings.dark ? 'Dark mode' : 'Light mode'}
          subtitle={settings.dark ? 'Tap for daylight' : 'Tap to go dark'}
          right={<DayNightSwitch dark={settings.dark} onChange={(dark) => update((s) => ({ ...s, dark }))} />}
        />
      </Card>

      <Section color="pink" label="Personalization">
        <Card>
          <Row
            icon="brush"
            title="Appearance"
            subtitle={`${DESIGNS[settings.design].name} · ${ACCENTS[settings.accent].name} · ${TEXT_SIZES[settings.textSize].name} text`}
            onPress={() => router.push('/profile/settings/appearance')}
          />
          <Row
            divider
            icon="language"
            title="Language"
            subtitle={LANGUAGES[settings.language].native}
            onPress={() => router.push('/profile/settings/language')}
          />
        </Card>
      </Section>

      <Section color="orange" label="Alerts">
        <Card>
          <Row
            icon="bell"
            title="Notifications"
            subtitle={!n.push ? 'Off' : alertsOn.length ? alertsOn.join(', ') : 'On, nothing selected'}
            onPress={() => router.push('/profile/settings/notifications')}
          />
        </Card>
      </Section>

      <Section color="blue" label="Privacy & Security">
        <Card>
          <Row
            icon="globe"
            title="Privacy"
            subtitle={WHO_SEES[settings.privacy.whoSees].summary}
            onPress={() => router.push('/profile/settings/privacy')}
          />
          <Row
            divider
            icon="shield"
            title="Security"
            subtitle={settings.security.grownUpLock ? 'Grown-up lock on' : 'Basic protection'}
            onPress={() => router.push('/profile/settings/security')}
          />
        </Card>
      </Section>

      <Card>
        <Row
          icon="sparkle"
          title="Your experience"
          subtitle="See it all together before saving"
          onPress={() => router.push('/profile/settings/experience')}
        />
      </Card>

      <Section color="purple" label="Account">
        <Card>
          <Row
            icon="person"
            title="Nickname"
            subtitle={username.trim() ? `Fin calls you “${username.trim()}”` : 'Pick the name Fin calls you'}
            onPress={changeNickname}
          />
          <Row
            divider
            icon="back"
            title="Sign out"
            subtitle="Switch to another account on this device"
            onPress={() => {
              signOut();
              resetOnboarding();
              router.replace('/onboarding/welcome');
            }}
          />
        </Card>
      </Section>

      {__DEV__ ? <DevMicDebugRow /> : null}

      <View style={{ alignItems: 'center', marginTop: 28, gap: 10 }}>
        <IconTile icon="heart" size={36} />
        <T size={13} color={t.subtext}>
          BraveVoice · Every voice is a brave voice
        </T>
      </View>
    </Screen>
  );
}

/** Developer builds only: live BraveMic readout for tuning thresholds in the simulator. */
function DevMicDebugRow() {
  const [on, setOn] = useState(isMicDebugEnabled);
  useEffect(() => onMicDebugToggle(setOn), []);
  return (
    <View style={{ marginTop: 24 }}>
      <Section color="purple" label="Developer">
        <Card>
          <Row
            icon="mic"
            title="Mic debug overlay"
            subtitle="Live volume, noise floor, word ticks, what the recognizer heard"
            right={<Toggle label="Mic debug overlay" value={on} onChange={setMicDebugEnabled} />}
          />
        </Card>
      </Section>
    </View>
  );
}
