// Parent Settings — the child's profile, child settings, parent controls, support pages, and the
// account section (change password, privacy/terms, support, sign out, and delete account).

import { useRouter } from 'expo-router';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, CORAL, Pill } from '@/components/app/grownup';
import { Card, Row, Screen, Section, T, Toggle } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { useMyStudents } from '@/hooks/use-my-students';
import { openEmail } from '@/lib/actions';
import { getSession, signOut } from '@/lib/accounts/session';
import { cloudDeleteMyAccount, linkParentByCode, updateMyDisplayName, updateMyPassword } from '@/lib/accounts/cloud';

const PRIVACY_URL = 'https://bravevoice.app/privacy';
const TERMS_URL = 'https://bravevoice.app/terms';

const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || '?';

export default function ParentSettingsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { resetOnboarding, mode, setMode } = useOnboarding();
  const session = getSession();
  const account = session?.role === 'parent' ? session.account : null;
  const { child, reload } = useMyStudents();
  const childName = child?.name || 'your child';
  const modeLabel = mode === 'older' ? 'Big Voices' : 'Little Voices';

  const editProfile = () =>
    Alert.prompt(
      'Edit name',
      'Your display name',
      (v) => {
        if (v?.trim()) void updateMyDisplayName(v);
      },
      'plain-text',
      account?.displayName ?? ''
    );

  const changeMode = () =>
    Alert.alert('Practice mode', 'Choose a mode', [
      { text: 'Little Voices (4–7)', onPress: () => setMode('young') },
      { text: 'Big Voices (8–12)', onPress: () => setMode('older') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const linkChild = () =>
    Alert.prompt(
      "Enter your child's code",
      'The T-code the therapist gave your child (e.g. T01YG22).',
      (v) => {
        const code = (v || '').trim().toUpperCase();
        if (!code) return;
        void (async () => {
          const res = await linkParentByCode(code);
          if (res) {
            await reload();
            Alert.alert('Linked! 🎉', `Connected to ${res.name}${res.therapistName ? ` · ${res.therapistName}` : ''}.`);
          } else {
            Alert.alert('Not found', 'That code isn’t recognized — check it with your child’s therapist.');
          }
        })();
      },
      'plain-text'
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
      'This permanently deletes your BraveVoice account and unlinks you from your child. This cannot be undone.',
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
  const locked = (
    <View style={{ opacity: 0.55 }} pointerEvents="none">
      <Toggle value onChange={() => {}} label="Required" />
    </View>
  );

  return (
    <Screen title="Settings" subtitle="Your child's settings, parent controls and account.">
      <Card style={styles.child} tint="blue">
        <Avatar initials={initialsOf(childName)} size={84} color="blue" />
        <View style={{ flex: 1, gap: 6 }}>
          <T size={28} weight="title">
            {childName}
          </T>
          <Pill label={modeLabel} color={BRAND} />
        </View>
        <BigButton label="Edit Profile" icon="pencil" variant="outline" onPress={editProfile} />
      </Card>

      <View style={styles.cols}>
        <View style={{ flex: 1 }}>
          <Section label="Child settings" color="blue">
            <Card>
              <Row icon="person" title="Child's name" right={value(childName)} />
              <Row icon="sparkle" title="Child's code" divider right={value(child?.studentCode ?? '—')} />
              <Row icon="sparkle" title={`Mode — ${modeLabel}`} divider right={change('Change Mode', changeMode)} />
              <Row
                icon="lock"
                title={child ? `Linked to ${childName}` : 'Not linked yet'}
                divider
                right={change('Link child', linkChild)}
              />
              <Row icon="mic" title="Voice recording" subtitle="Never kept — on-device only" divider right={locked} />
            </Card>
          </Section>
        </View>

        <View style={{ flex: 1 }}>
          <Section label="Parent controls" color="purple">
            <Card>
              <Row icon="shield" title="Share progress with therapist" subtitle="Scores only — never voice" right={locked} />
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
          <Row icon="person" title={account?.displayName ?? 'Parent'} subtitle={account ? `@${account.username}` : undefined} />
          <Row icon="lock" title="Change password" divider onPress={changePassword} />
          <Row icon="shield" title="Privacy policy" divider onPress={() => void Linking.openURL(PRIVACY_URL)} />
          <Row
            icon="shield"
            title="Terms of service"
            subtitle="Includes COPPA compliance for children's data"
            divider
            onPress={() => void Linking.openURL(TERMS_URL)}
          />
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
  child: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 22, marginBottom: 26 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
});
