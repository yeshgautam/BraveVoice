// "Add a student": no name is ever typed or stored. The therapist just taps Generate and a new
// 9-character sign-in code is revealed. The child picks their own nickname when they sign in.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';

import { BigButton } from '@/components/app/grownup';
import { Card, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { CloudStudent, createStudentCloud } from '@/lib/accounts/cloud';
import { shareText } from '@/lib/actions';

export default function AddStudentScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [student, setStudent] = useState<CloudStudent | null>(null);

  const generate = async () => {
    if (busy || student) return;
    setBusy(true);
    try {
      // No name is sent or stored — the cloud keeps only the code.
      const created = await createStudentCloud('');
      setStudent(created); // triggers the reveal animation
    } catch (e) {
      setBusy(false);
      Alert.alert('Could not create a code', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  return (
    <Screen title="Add a student" subtitle="Generate a sign-in code to share — no name needed." back>
      <View style={styles.finRow}>
        <WavingFin size={140} routine={student ? ['cheer', 'proud', 'wave'] : ['wave', 'proud', 'lookAt']} />
      </View>

      {!student ? (
        <Animated.View exiting={FadeOut.duration(260)}>
          <Card padded style={{ gap: 12 }}>
            <T size={16} weight="titleSoft">
              A fresh code for a new student
            </T>
            <T size={14} color={t.subtext}>
              We create a 9-character code like <T weight="heavy">T01STK29R</T> to sign in on any iPad — no
              password and no name. The child picks their own nickname when they first sign in, and that
              nickname (never a real name) is what you’ll see on your caseload.
            </T>
          </Card>
          <View style={{ height: 22 }} />
          <BigButton label={busy ? 'Generating…' : 'Generate code'} icon="plus" onPress={generate} />
        </Animated.View>
      ) : (
        <Animated.View entering={ZoomIn.springify().damping(13).delay(180)}>
          <Card padded style={styles.reveal} tint="teal">
            <T size={15} weight="bold" color={t.subtext}>
              NEW SIGN-IN CODE
            </T>
            <T size={52} weight="fun" color={t.accent} style={styles.code}>
              {student.studentCode}
            </T>
            <T size={14} color={t.subtext} style={{ textAlign: 'center' }}>
              Share this with the child. They enter it after the class code to sign in on any iPad.
            </T>
          </Card>
          <View style={{ height: 18 }} />
          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <BigButton
                label="Share code"
                icon="share"
                onPress={() => shareText(`BraveVoice sign-in code: ${student.studentCode}`, 'Student code')}
              />
            </View>
            <View style={{ flex: 1 }}>
              <BigButton label="Done" icon="check" variant="outline" onPress={() => router.back()} />
            </View>
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  finRow: { alignItems: 'center', marginBottom: 10 },
  reveal: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  code: { letterSpacing: 6, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 14 },
});
