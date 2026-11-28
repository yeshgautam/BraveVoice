import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { Card, Row, Screen, Section, Toggle } from '@/components/app/ui';
import { AppSettings, useSettings } from '@/contexts/settings-context';
import { useOnboarding } from '@/contexts/onboarding-context';
import { signOut as signOutSession } from '@/lib/accounts/session';

export default function SecurityScreen() {
  const router = useRouter();
  const { settings, update } = useSettings();
  const { resetOnboarding } = useOnboarding();
  const sec = settings.security;
  const set = (patch: Partial<AppSettings['security']>) =>
    update((s) => ({ ...s, security: { ...s.security, ...patch } }));

  const signOut = () =>
    Alert.alert('Sign out?', 'You can sign back in with your username or class code.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          signOutSession();
          resetOnboarding();
          router.replace('/onboarding/welcome');
        },
      },
    ]);

  return (
    <Screen title="Security" subtitle="Keep your BraveVoice safe." back showPending>
      <Section color="pink" label="Grown-up controls">
        <Card>
          <Row
            icon="lock"
            title="Grown-up lock"
            subtitle="A quick question gates Settings so a grown-up has to open it"
            right={<Toggle value={sec.grownUpLock} onChange={(v) => set({ grownUpLock: v })} label="Grown-up lock" />}
          />
        </Card>
      </Section>

      <Section color="orange" label="Account">
        <Card>
          <Row icon="signout" title="Sign out" subtitle="Leave this iPad's account" onPress={signOut} />
        </Card>
      </Section>
    </Screen>
  );
}
