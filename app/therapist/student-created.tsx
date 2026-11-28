// Shown right after a therapist adds a student: their new code + login (username + one-time
// password), with a clear note that the password is one-time and the student changes it on first
// sign-in. The temp password is passed in once and never shown again.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BigButton } from '@/components/app/grownup';
import { Card, Icon, IconName, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { shareText } from '@/lib/actions';

export default function StudentCreatedScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { name, code, username, temp } = useLocalSearchParams<{
    name: string;
    code: string;
    username: string;
    temp: string;
  }>();
  const who = name || 'Your student';

  const shareAll = () =>
    shareText(
      `BraveVoice login for ${who}:\n\n` +
        `Username: ${username}\n` +
        `One-time password: ${temp}\n` +
        `Student code: ${code}\n\n` +
        `${who} will create their own password the first time they sign in.`,
      'BraveVoice login'
    );

  return (
    <Screen title={`${who} is ready! 🎉`} subtitle="Share these so they can sign in." back>
      <View style={styles.finRow}>
        <WavingFin size={120} routine={['wave', 'cheer', 'proud']} />
      </View>

      <Cred label="Username" value={username ?? ''} icon="person" color="#1A6FA8" t={t} />
      <Cred label="One-time password" value={temp ?? ''} icon="lock" color="#E8724A" t={t} />
      <Cred label="Student code" value={code ?? ''} icon="sparkle" color="#16A34A" t={t} />

      <View style={[styles.warn, { borderColor: '#E8724A', backgroundColor: '#E8724A18' }]}>
        <Icon name="alert" size={24} color="#E8724A" strokeWidth={2.6} />
        <T size={15} weight="bold" color={t.text} style={{ flex: 1 }}>
          This is a one-time password. {who} will create their own the first time they sign in — and
          it won&apos;t be shown here again, so write it down or share it now.
        </T>
      </View>

      <BigButton label="Share login details" icon="share" onPress={shareAll} />
      <View style={{ height: 12 }} />
      <BigButton label="Done" icon="check" variant="outline" onPress={() => router.back()} />
    </Screen>
  );
}

function Cred({
  label,
  value,
  icon,
  color,
  t,
}: {
  label: string;
  value: string;
  icon: IconName;
  color: string;
  t: ReturnType<typeof useAppTheme>;
}) {
  return (
    <Card style={styles.cred}>
      <View style={[styles.credIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={22} color="#FFFFFF" strokeWidth={2.6} />
      </View>
      <View style={{ flex: 1 }}>
        <T size={13} weight="bold" color={t.subtext}>
          {label.toUpperCase()}
        </T>
        <T size={30} weight="title" style={{ letterSpacing: 1 }}>
          {value}
        </T>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  finRow: { alignItems: 'center', marginBottom: 8 },
  cred: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, marginBottom: 12 },
  credIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 18,
    padding: 16,
    marginTop: 4,
    marginBottom: 20,
  },
});
