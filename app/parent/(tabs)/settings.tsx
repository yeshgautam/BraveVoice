// Parent Settings — the child's profile, practice reminders, child settings, parent controls,
// support pages (Understanding Stuttering, Sound Diagnostic), game testing, account and sign out.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, Pill } from '@/components/app/grownup';
import { Card, Row, Screen, Section, T, Toggle } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { CHILD, PARENT_EMAIL, PARENT_NAME } from '@/constants/parent-data';
import { useOnboarding } from '@/contexts/onboarding-context';
import { openEmail } from '@/lib/actions';
import { getSession, signOut } from '@/lib/accounts/session';
import {
  linkStudentToClassCode,
  listStudentsForParent,
  updateAccountName,
  updateAccountPassword,
} from '@/lib/accounts/store';

const REMINDER_SETTINGS = [
  { key: 'daily', label: 'Daily practice reminder', default: true, valueLabel: '6:00 PM' },
  { key: 'homework-due', label: 'Homework due reminders', default: true, valueLabel: null },
  { key: 'weekly-report', label: 'Weekly progress report', default: true, valueLabel: null },
  { key: 'therapist-messages', label: 'Therapist messages', default: true, valueLabel: null },
] as const;

const ACCOUNT_ROWS = ['Change password', 'Privacy policy', 'Terms of service', 'Contact support'];

export default function ParentSettingsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { resetOnboarding, mode, setMode } = useOnboarding();
  const [reminders, setReminders] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(REMINDER_SETTINGS.map((r) => [r.key, r.default]))
  );
  const [soundEffects, setSoundEffects] = useState(true);
  const [music, setMusic] = useState(true);
  const [parentPin, setParentPin] = useState(false);
  const [leaderboard, setLeaderboard] = useState(true);
  const session = getSession();
  const account = session?.role === 'parent' ? session.account : null;
  const child = account ? listStudentsForParent(account.id)[0] : null;
  const childName = child?.name ?? CHILD.name;
  const childAge = child?.age ?? CHILD.age;
  const modeLabel = mode === 'older' ? 'Big Voices' : 'Little Voices';

  const editProfile = () =>
    Alert.prompt(
      'Edit name',
      'Your display name',
      (v) => {
        if (v?.trim() && account) updateAccountName(account.id, v);
      },
      'plain-text',
      account?.displayName ?? PARENT_NAME
    );

  const changeMode = () =>
    Alert.alert('Practice mode', 'Choose a mode', [
      { text: 'Little Voices (4–7)', onPress: () => setMode('young') },
      { text: 'Big Voices (8–12)', onPress: () => setMode('older') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const changeClassCode = () =>
    Alert.prompt(
      'Enter class code',
      "Link your child to a therapist's class.",
      (v) => {
        const code = (v || '').trim().toUpperCase();
        if (!code) return;
        if (!child) {
          Alert.alert('No child yet', 'Add your child before linking a class code.');
          return;
        }
        const res = linkStudentToClassCode(child.id, code);
        if (res) Alert.alert('Linked! 🎉', `Connected to ${res.therapistName}.`);
        else Alert.alert('Not found', 'That code isn’t recognized — check it with your therapist.');
      },
      'plain-text'
    );

  const onAccountRow = (label: string) => {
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
      Alert.alert('BraveVoice', 'Version 1.0 · Private by design. Your child’s data stays on this device.');
    }
  };

  const value = (text: string) => (
    <T size={16} weight="bold" color={t.subtext}>
      {text}
    </T>
  );
  const change = (label: string, onPress: () => void) => (
    <Bouncy waitForFlip={false} onPress={onPress} accessibilityLabel={label}>
      <Pill label="Change" color={BRAND} solid />
    </Bouncy>
  );
  // Required settings: shown on, but can't be switched off.
  const locked = (
    <View style={{ opacity: 0.55 }} pointerEvents="none">
      <Toggle value onChange={() => {}} label="Required" />
    </View>
  );

  return (
    <Screen title="Settings" subtitle="Reminders, your child's settings and parent controls.">
      <Card style={styles.child} tint="blue">
        <Avatar initials={CHILD.initials} size={84} color="blue" />
        <View style={{ flex: 1, gap: 6 }}>
          <T size={28} weight="title">
            {childName}
          </T>
          <Pill label={`${modeLabel} · Age ${childAge}`} color={BRAND} />
        </View>
        <BigButton label="Edit Profile" icon="pencil" variant="outline" onPress={editProfile} />
      </Card>

      <View style={styles.cols}>
        <View style={{ flex: 1 }}>
          <Section label="Practice reminders" color="orange">
            <Card>
              {REMINDER_SETTINGS.map((r, i) => (
                <Row
                  key={r.key}
                  icon={
                    r.key === 'daily'
                      ? 'timer'
                      : r.key === 'homework-due'
                        ? 'clipboard'
                        : r.key === 'weekly-report'
                          ? 'chart'
                          : 'message'
                  }
                  title={r.label}
                  subtitle={r.valueLabel && reminders[r.key] ? r.valueLabel : undefined}
                  divider={i > 0}
                  right={
                    <Toggle
                      label={r.label}
                      value={reminders[r.key]}
                      onChange={(v) => setReminders((prev) => ({ ...prev, [r.key]: v }))}
                    />
                  }
                />
              ))}
            </Card>
          </Section>

          <Section label="Child settings" color="blue">
            <Card>
              <Row icon="person" title="Child's name" right={value(childName)} />
              <Row icon="calendar" title="Age" divider right={value(String(childAge))} />
              <Row
                icon="sparkle"
                title={`Mode — ${modeLabel}`}
                divider
                right={change('Change Mode', changeMode)}
              />
              <Row
                icon="users"
                title={`Class code — ${child?.classCode ?? 'Not linked'}`}
                divider
                right={change('Change Class Code', changeClassCode)}
              />
              <Row
                icon="volume"
                title="Sound effects"
                divider
                right={<Toggle label="Sound effects" value={soundEffects} onChange={setSoundEffects} />}
              />
              <Row
                icon="music"
                title="Music"
                divider
                right={<Toggle label="Music" value={music} onChange={setMusic} />}
              />
              <Row icon="mic" title="Voice recording" subtitle="Required" divider right={locked} />
            </Card>
          </Section>
        </View>

        <View style={{ flex: 1 }}>
          <Section label="Parent controls" color="purple">
            <Card>
              <Row
                icon="lock"
                title="Require parent PIN"
                subtitle="To access settings"
                right={<Toggle label="Parent PIN" value={parentPin} onChange={setParentPin} />}
              />
              <Row icon="timer" title="Screen time limit" subtitle="Per session" divider right={value('15 minutes')} />
              <Row
                icon="trophy"
                title="Allow leaderboard"
                divider
                right={<Toggle label="Leaderboard" value={leaderboard} onChange={setLeaderboard} />}
              />
              <Row icon="shield" title="Share progress with therapist" subtitle="Required" divider right={locked} />
            </Card>
          </Section>

          <Section label="Support" color="teal">
            <Card>
              <Row
                icon="book"
                title="Understanding Stuttering"
                subtitle="Disfluency types, what helps, what to avoid"
                onPress={() => router.push('/parent/understanding-stuttering')}
              />
              <Row
                icon="mic"
                title="Sound Diagnostic Assessment"
                subtitle="A quick baseline check of which sounds are toughest"
                divider
                onPress={() => router.push('/parent/diagnostic-assessment')}
              />
            </Card>
          </Section>

          <Section label="Game testing" color="pink">
            <Card>
              <Row
                icon="games"
                title="Self-Grade Games"
                subtitle="Play and grade every game (1–3 stars)"
                onPress={() => router.push('/parent/self-grade')}
              />
            </Card>
          </Section>
        </View>
      </View>

      <Section label="Account" color="green">
        <Card>
          <Row
            icon="person"
            title={account?.displayName ?? PARENT_NAME}
            subtitle={account ? `@${account.username}` : PARENT_EMAIL}
          />
          {ACCOUNT_ROWS.map((label) => (
            <Row
              key={label}
              icon={label === 'Change password' ? 'lock' : label === 'Contact support' ? 'message' : 'shield'}
              title={label}
              subtitle={label === 'Terms of service' ? "Includes COPPA compliance for children's data" : undefined}
              divider
              onPress={() => onAccountRow(label)}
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
  child: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 22, marginBottom: 26 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
});
