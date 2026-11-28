// Shown right after a therapist adds a student: their new sign-in code. The student enters this one
// code (no password) on any iPad to sign in and connect to this therapist.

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
  const { name, code, classCode } = useLocalSearchParams<{ name: string; code: string; classCode: string }>();
  const who = name || 'Your student';

  const shareAll = () =>
    shareText(
      `${who}'s BraveVoice sign-in code: ${code}\n\nOpen BraveVoice → "I have a student code" → enter ${code}. That's it — no password.`,
      'BraveVoice sign-in code'
    );

  return (
    <Screen title={`${who} is ready! 🎉`} subtitle="Share this code so they can sign in." back>
      <View style={styles.finRow}>
        <WavingFin size={120} routine={['wave', 'cheer', 'proud']} />
      </View>

      <Cred label="Sign-in code" value={code ?? ''} icon="sparkle" color="#16A34A" t={t} big />
      {classCode ? <Cred label="Your class code" value={classCode} icon="lock" color="#1A6FA8" t={t} /> : null}

      <View style={[styles.note, { borderColor: '#1A6FA8', backgroundColor: '#1A6FA818' }]}>
        <Icon name="check" size={24} color="#1A6FA8" strokeWidth={2.6} />
        <T size={15} weight="bold" color={t.text} style={{ flex: 1 }}>
          {who} enters this code on any iPad — &quot;I have a student code&quot; — to sign in and connect to
          you. No password to remember. Their practice shows up on your dashboard automatically.
        </T>
      </View>

      <BigButton label="Share code" icon="share" onPress={shareAll} />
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
  big,
}: {
  label: string;
  value: string;
  icon: IconName;
  color: string;
  t: ReturnType<typeof useAppTheme>;
  big?: boolean;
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
        <T size={big ? 40 : 26} weight="title" style={{ letterSpacing: 2 }}>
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
  note: {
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
