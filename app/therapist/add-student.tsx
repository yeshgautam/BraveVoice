// Themed "Add a student": the therapist types the child's full name; on create, the name card
// animates away and the generated 9-character sign-in code is revealed with a spring.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';

import { BigButton } from '@/components/app/grownup';
import { Card, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { CloudStudent, createStudentCloud } from '@/lib/accounts/cloud';
import { saveRosterEntry } from '@/lib/session-sync/database';
import { shareText } from '@/lib/actions';

export default function AddStudentScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [student, setStudent] = useState<CloudStudent | null>(null);

  const add = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy || student) return;
    setBusy(true);
    try {
      const created = await createStudentCloud(trimmed);
      saveRosterEntry(created.studentCode, trimmed); // device-only name↔code (not synced)
      setStudent(created); // triggers the reveal animation
    } catch (e) {
      setBusy(false);
      Alert.alert('Could not add student', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const previewInitials = name.trim().slice(0, 2).toUpperCase() || 'YG';
  const firstName = name.trim().split(/\s+/)[0] || 'Student';

  return (
    <Screen title="Add a student" subtitle="Create a student and get their sign-in code to share." back>
      <View style={styles.finRow}>
        <WavingFin size={140} routine={student ? ['cheer', 'proud', 'wave'] : ['wave', 'proud', 'lookAt']} />
      </View>

      {!student ? (
        <Animated.View exiting={FadeOut.duration(260)}>
          <Card padded style={{ gap: 12 }}>
            <T size={14} weight="bold" color={t.subtext}>
              CHILD&apos;S FULL NAME
            </T>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Sam Rivera"
              placeholderTextColor={t.subtext}
              autoFocus
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={add}
              editable={!busy}
              style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
            />
            <T size={13} color={t.subtext}>
              They&apos;ll get a 9-character code like{' '}
              <T weight="heavy">T01{previewInitials}K29R</T> to sign in on any iPad — no password. The real
              name is never shown to the child.
            </T>
          </Card>
          <View style={{ height: 22 }} />
          <BigButton label={busy ? 'Creating…' : 'Create student'} icon="plus" onPress={add} />
        </Animated.View>
      ) : (
        <Animated.View entering={ZoomIn.springify().damping(13).delay(180)}>
          <Card padded style={styles.reveal} tint="teal">
            <T size={15} weight="bold" color={t.subtext}>
              {firstName}&apos;S SIGN-IN CODE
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
                onPress={() => shareText(`${firstName}'s BraveVoice code: ${student.studentCode}`, 'Student code')}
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
  input: { fontSize: 24, fontWeight: '700', borderWidth: 2, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16 },
  reveal: { alignItems: 'center', gap: 10, paddingVertical: 28 },
  code: { letterSpacing: 6, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 14 },
});
