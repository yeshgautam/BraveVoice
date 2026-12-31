// Profile tab — avatar, hero nickname (never a real name), quick stats and "What Fin knows"
// (everything the child told Fin during onboarding). The gear opens Settings.

import { useRouter } from 'expo-router';
import { Alert, Share, StyleSheet, View } from 'react-native';

import { Card, Chip, CircleButton, Row, Screen, Section, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { FOCUS_OPTIONS } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { useProgress } from '@/contexts/progress-context';
import { useSettings } from '@/contexts/settings-context';
import { createParentInviteCloud, setStudentNicknameCloud, studentByCodeCloud } from '@/lib/accounts/cloud';
import { currentStudentCode, signInCloudStudent } from '@/lib/accounts/session';

export default function ProfileScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { username, setUsername, focuses, classCode, therapistName, connectToTherapist } = useOnboarding();
  const { streakDays, totalXP, gameStats } = useProgress();
  const { settings } = useSettings();

  // Grown-up lock: when on, a simple sum gates the Settings screen so a child can't change it.
  const openSettings = () => {
    if (!settings.security.grownUpLock) {
      router.push('/profile/settings');
      return;
    }
    const a = 3 + Math.floor(Math.random() * 6);
    const b = 2 + Math.floor(Math.random() * 6);
    Alert.prompt(
      'Grown-ups only 🔒',
      `What is ${a} + ${b}?`,
      (v) => {
        if (parseInt((v || '').trim(), 10) === a + b) router.push('/profile/settings');
        else Alert.alert('Not quite', 'Ask a grown-up to open settings.');
      },
      'plain-text'
    );
  };

  // Enter (or change) the therapist-given code after onboarding — connects to that student record
  // in the cloud, so it works even if the code came from a different device.
  const joinClassCode = () =>
    Alert.prompt(
      classCode ? 'Change your code' : 'Enter your code',
      'The code your therapist gave you (e.g. T01YG22).',
      (raw) => {
        const code = (raw || '').trim().toUpperCase();
        if (!code) return;
        void (async () => {
          const stu = await studentByCodeCloud(code);
          if (!stu) {
            Alert.alert('Hmm, that code isn’t right', 'Ask your therapist to check the code and try again.');
            return;
          }
          signInCloudStudent(stu);
          connectToTherapist(code);
          const welcome = () =>
            Alert.alert('You’re in! 🎉', stu.therapistName ? `Connected to ${stu.therapistName}.` : 'Your class is connected.');
          // First time signing in with a code: let them pick the name Fin greets them with.
          if (!username.trim()) {
            Alert.prompt(
              'Pick a username',
              'This is the name Fin will call you on your home screen. No real names!',
              (v) => {
                const name = (v || '').trim();
                if (name) {
                  setUsername(name);
                  void setStudentNicknameCloud(code, name);
                }
                welcome();
              },
              'plain-text'
            );
          } else {
            void setStudentNicknameCloud(code, username);
            welcome();
          }
        })();
      },
      'plain-text'
    );

  // Invite a grown-up to follow along — mints a one-time code (expires in 20 min) and opens the
  // share sheet. The permanent login code is never shared.
  const inviteParent = () => {
    const code = currentStudentCode();
    if (!code) {
      Alert.alert('Almost there', 'Finish setting up your account first, then you can invite a grown-up.');
      return;
    }
    void (async () => {
      const invite = await createParentInviteCloud(code);
      if (!invite) {
        Alert.alert('Hmm, try again', 'Could not make an invite code right now. Check your connection and try again.');
        return;
      }
      const nick = username.trim() || 'your child';
      const msg = `Follow ${nick}'s BraveVoice practice! Open BraveVoice → Parent → Settings → Link child, and enter this code:\n\n${invite.code}\n\nIt works once and expires in 20 minutes.`;
      Alert.alert(
        'Parent invite code 👋',
        `Give this to your grown-up:\n\n${invite.code}\n\nIt works once and expires in 20 minutes.`,
        [
          { text: 'Share', onPress: () => void Share.share({ message: msg }) },
          { text: 'Done', style: 'cancel' },
        ]
      );
    })();
  };

  const nickname = username.trim() || 'Brave Hero';
  const myCode = currentStudentCode();
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const practicing = FOCUS_OPTIONS.filter((o) => focuses.includes(o.value)).map((o) => o.title);

  const stats = [
    { value: streakDays, label: 'Day streak', color: '#F97316' },
    { value: totalXP, label: 'Stars', color: '#F59E0B' },
    { value: gamesPlayed, label: 'Games played', color: '#7C5CF5' },
  ];

  return (
    <Screen
      title="Profile"
      center
      right={<CircleButton icon="gear" label="Settings" onPress={openSettings} />}>
      <View style={styles.header}>
        <View style={[styles.avatarRing, { borderColor: t.accent }]}>
          <View style={[styles.avatar, { backgroundColor: t.accentSoft }]}>
            <WavingFin size={150} routine={['wave', 'proud', 'lookAt', 'cheer', 'thinking']} />
          </View>
        </View>
        <T size={36} weight="title" style={{ marginTop: 14 }}>
          {nickname}
        </T>
        <T size={15} color={t.subtext}>
          @{nickname.toLowerCase().replace(/\s+/g, '')}
        </T>
      </View>

      <Card style={styles.stats}>
        {stats.map((s, i) => (
          <View
            key={s.label}
            style={[styles.stat, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: t.border }]}>
            <T size={38} weight="fun" color={s.color}>
              {s.value}
            </T>
            <T size={13} color={t.subtext}>
              {s.label}
            </T>
          </View>
        ))}
      </Card>

      <Card style={{ marginBottom: 28 }}>
        <Row
          icon="sparkle"
          color="purple"
          title="Meet the gang"
          subtitle="Fin, Shelly and Bruno — see all their moves"
          onPress={() => router.push('/profile/characters')}
        />
      </Card>

      <Section label="What Fin knows" color="teal">
        <Card padded style={{ gap: 18 }}>
          <ChipGroup label="Practicing" items={practicing.length ? practicing : ['Not picked yet']} />
          {myCode ? <ChipGroup label="My login code (to play on another iPad)" items={[myCode]} /> : null}
          <ChipGroup
            label="My class"
            items={classCode ? [therapistName ?? 'My therapist', `Code ${classCode}`] : ['Not connected yet']}
          />
          <Row
            icon="lock"
            color="teal"
            title={classCode ? 'Change class code' : 'Join a class code'}
            subtitle={classCode ? 'Connect to a different therapist' : "Add your therapist's code to connect"}
            onPress={joinClassCode}
          />
          <Row
            icon="person"
            color="purple"
            title="Invite a parent"
            subtitle="Send a grown-up a one-time code so they can follow your progress"
            divider
            onPress={inviteParent}
          />
        </Card>
      </Section>
    </Screen>
  );
}

function ChipGroup({ label, items }: { label: string; items: string[] }) {
  const t = useAppTheme();
  return (
    <View style={{ gap: 10 }}>
      <T size={14} weight="bold" color={t.subtext}>
        {label}
      </T>
      <View style={styles.chips}>
        {items.map((it) => (
          <Chip key={it} label={it} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginTop: 8, marginBottom: 24 },
  avatarRing: { width: 168, height: 168, borderRadius: 84, borderWidth: 3, padding: 6 },
  avatar: { flex: 1, borderRadius: 80, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  stats: { flexDirection: 'row', marginBottom: 28 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 18, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
