// Therapist Settings — profile, class code (copy / share), notification alerts, app defaults,
// account and sign out.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Avatar, BigButton, BRAND } from '@/components/app/grownup';
import { Card, IconName, Row, Screen, Section, T, Toggle } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { openEmail, shareText } from '@/lib/actions';
import { getSession, signOut } from '@/lib/accounts/session';
import { updateAccountName, updateAccountPassword } from '@/lib/accounts/store';

const NOTIFICATION_SETTINGS: { key: string; label: string; default: boolean; icon: IconName }[] = [
  { key: 'homework', label: 'Homework completed alerts', default: true, icon: 'clipboard' },
  { key: 'inactivity', label: 'Student inactivity alerts', default: true, icon: 'alert' },
  { key: 'weekly', label: 'Weekly report email', default: true, icon: 'chart' },
  { key: 'reminders', label: 'Session reminders', default: false, icon: 'calendar' },
];

const APP_SETTINGS: { key: string; label: string; value: string; icon: IconName }[] = [
  { key: 'session-length', label: 'Default session length', value: '10 minutes', icon: 'timer' },
  { key: 'reps', label: 'Default repetitions', value: '10', icon: 'sparkle' },
  { key: 'target', label: 'Fluency target score', value: '80%', icon: 'trophy' },
  { key: 'language', label: 'Language', value: 'English', icon: 'language' },
];

const ACCOUNT_ROWS = ['Change password', 'Privacy policy', 'Terms of service', 'Contact support'];

export default function TherapistSettingsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { resetOnboarding } = useOnboarding();
  const session = getSession();
  const account = session?.role === 'therapist' ? session.account : null;
  const [name, setName] = useState(account?.displayName ?? 'Therapist');
  const classCode = account?.classCode ?? '';
  const [notifications, setNotifications] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(NOTIFICATION_SETTINGS.map((n) => [n.key, n.default]))
  );

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'T';

  const shareCode = () =>
    shareText(`Join my BraveVoice class with code: ${classCode}`, 'Class code');

  const editName = () =>
    Alert.prompt(
      'Edit name',
      'Your display name',
      (v) => {
        if (v && v.trim() && account) {
          updateAccountName(account.id, v);
          setName(v.trim());
        }
      },
      'plain-text',
      name
    );

  const accountRowAction = (label: string) => {
    if (label === 'Change password') {
      Alert.prompt(
        'New password',
        'At least 6 characters',
        (v) => {
          if (v && v.length >= 6 && account) updateAccountPassword(account.id, v);
        },
        'secure-text'
      );
    } else if (label === 'Contact support') {
      openEmail('support@bravevoice.app', 'BraveVoice support');
    } else {
      // Privacy policy / Terms of service / about
      Alert.alert('BraveVoice', 'Version 1.0 · Private by design. Your data stays on this device.');
    }
  };

  return (
    <Screen title="Settings" subtitle="Your profile, class code and notifications.">
      <View style={styles.top}>
        <Card style={styles.profile} tint="teal">
          <Avatar initials={initials} size={84} color="teal" />
          <View style={{ flex: 1, gap: 2 }}>
            <T size={26} weight="title">
              Hi, {name}
            </T>
            <T size={15} color={t.subtext}>
              Speech Language Pathologist
            </T>
          </View>
          <BigButton label="Edit Profile" icon="pencil" variant="outline" onPress={editName} />
        </Card>
        <Card style={styles.code} tint="blue">
          <T size={14} weight="heavy" color={t.subtext}>
            MY CLASS CODE
          </T>
          <T size={44} weight="fun" color={BRAND} style={{ letterSpacing: 4 }}>
            {classCode}
          </T>
          <T size={14} color={t.subtext}>
            Share this code with your students
          </T>
          <View style={styles.codeBtns}>
            <BigButton label="Share code" icon="share" onPress={shareCode} />
            <BigButton label="Share" icon="share" variant="outline" onPress={shareCode} />
          </View>
        </Card>
      </View>

      <View style={styles.cols}>
        <View style={{ flex: 1 }}>
          <Section label="Notifications" color="orange">
            <Card>
              {NOTIFICATION_SETTINGS.map((n, i) => (
                <Row
                  key={n.key}
                  icon={n.icon}
                  title={n.label}
                  divider={i > 0}
                  right={
                    <Toggle
                      label={n.label}
                      value={notifications[n.key]}
                      onChange={(v) => setNotifications((prev) => ({ ...prev, [n.key]: v }))}
                    />
                  }
                />
              ))}
            </Card>
          </Section>
        </View>
        <View style={{ flex: 1 }}>
          <Section label="App settings" color="blue">
            <Card>
              {APP_SETTINGS.map((s, i) => (
                <Row
                  key={s.key}
                  icon={s.icon}
                  title={s.label}
                  divider={i > 0}
                  onPress={() => Alert.alert(s.label, `Currently set to ${s.value}.`)}
                  right={
                    <T size={16} weight="bold" color={t.subtext}>
                      {s.value}
                    </T>
                  }
                />
              ))}
            </Card>
          </Section>
        </View>
      </View>

      <Section label="Account" color="green">
        <Card>
          {ACCOUNT_ROWS.map((label, i) => (
            <Row
              key={label}
              icon={label === 'Change password' ? 'lock' : label === 'Contact support' ? 'message' : 'shield'}
              title={label}
              divider={i > 0}
              onPress={() => accountRowAction(label)}
            />
          ))}
        </Card>
      </Section>

      <BigButton
        label="Sign Out"
        icon="signout"
        variant="coral"
        onPress={() => {
          signOut();
          resetOnboarding();
          router.replace('/onboarding/welcome');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: 16, marginBottom: 26 },
  profile: { flex: 1.2, flexDirection: 'row', alignItems: 'center', gap: 18, padding: 22 },
  code: { flex: 1, alignItems: 'center', gap: 4, padding: 20 },
  codeBtns: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
});
