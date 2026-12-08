// Therapist Settings — profile, class code (copy / share), account (change password, privacy/terms,
// support, sign out, delete account). All account edits go to the cloud profile.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, CORAL } from '@/components/app/grownup';
import { Card, Row, Screen, Section, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { openEmail, shareText } from '@/lib/actions';
import { getSession, signOut } from '@/lib/accounts/session';
import { cloudDeleteMyAccount, updateMyDisplayName, updateMyPassword } from '@/lib/accounts/cloud';
import { listRoster, rosterCsv } from '@/lib/session-sync/database';

const PRIVACY_URL = 'https://bravevoice.app/privacy';
const TERMS_URL = 'https://bravevoice.app/terms';

export default function TherapistSettingsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { resetOnboarding } = useOnboarding();
  const session = getSession();
  const account = session?.role === 'therapist' ? session.account : null;
  const [name, setName] = useState(account?.displayName ?? 'Therapist');
  const classCode = account?.classCode ?? '';

  const initials =
    name.split(/\s+/).filter(Boolean).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || 'T';

  const shareCode = () => shareText(`Join my BraveVoice class with code: ${classCode}`, 'Class code');

  const editName = () =>
    Alert.prompt(
      'Edit name',
      'Your display name',
      (v) => {
        if (v && v.trim()) {
          void updateMyDisplayName(v);
          setName(v.trim());
        }
      },
      'plain-text',
      name
    );

  const changePassword = () =>
    Alert.prompt(
      'New password',
      'At least 6 characters',
      (v) => {
        if (v && v.length >= 6) void updateMyPassword(v);
      },
      'secure-text'
    );

  const deleteAccount = () =>
    Alert.alert(
      'Delete account?',
      'This permanently deletes your therapist account and removes your students and their data from the cloud. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              const ok = await cloudDeleteMyAccount();
              if (!ok) {
                Alert.alert('Could not delete', 'Something went wrong. Please try again.');
                return;
              }
              signOut();
              resetOnboarding();
              router.replace('/onboarding/welcome');
            })();
          },
        },
      ]
    );

  return (
    <Screen title="Settings" subtitle="Your profile, class code and account.">
      <View style={styles.top}>
        <Card style={styles.profile} tint="teal">
          <Avatar initials={initials} size={84} color="teal" />
          <View style={{ flex: 1, gap: 2 }}>
            <T size={26} weight="title">
              Hi, {name}
            </T>
            <T size={15} color={t.subtext}>
              Speech-Language Pathologist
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
          </View>
        </Card>
      </View>

      <Section label="Student roster" color="blue">
        <Card>
          <Row
            icon="copy"
            title="Export student roster (CSV)"
            subtitle="Your private name ↔ code list — kept only on this device, never in the cloud"
            onPress={() => {
              if (listRoster().length === 0) {
                Alert.alert('No students yet', 'Add a student first to build your roster.');
                return;
              }
              shareText(rosterCsv(), 'BraveVoice student roster');
            }}
          />
        </Card>
      </Section>

      <Section label="Account" color="green">
        <Card>
          <Row icon="lock" title="Change password" onPress={changePassword} />
          <Row icon="shield" title="Privacy policy" divider onPress={() => void Linking.openURL(PRIVACY_URL)} />
          <Row icon="shield" title="Terms of service" divider onPress={() => void Linking.openURL(TERMS_URL)} />
          <Row icon="message" title="Contact support" divider onPress={() => openEmail('supportbravevoice@gmail.com', 'BraveVoice support')} />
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

      <Bouncy onPress={deleteAccount} accessibilityLabel="Delete account" style={{ alignSelf: 'center', marginTop: 20 }}>
        <T size={15} weight="bold" color={CORAL}>
          Delete account
        </T>
      </Bouncy>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: 16, marginBottom: 26 },
  profile: { flex: 1.2, flexDirection: 'row', alignItems: 'center', gap: 18, padding: 22 },
  code: { flex: 1, alignItems: 'center', gap: 4, padding: 20 },
  codeBtns: { flexDirection: 'row', gap: 10, marginTop: 10 },
});
