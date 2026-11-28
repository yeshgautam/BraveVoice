// Themed "Add a student" screen (not a popup): the therapist types the child's name, we create the
// student in the cloud and hand off to the code-reveal screen.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';

import { BigButton } from '@/components/app/grownup';
import { Card, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { useAppTheme } from '@/constants/app-theme';
import { createStudentCloud } from '@/lib/accounts/cloud';

export default function AddStudentScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const student = await createStudentCloud(trimmed);
      router.replace({
        pathname: '/therapist/student-created',
        params: { name: trimmed, code: student.studentCode, classCode: student.classCode ?? '' },
      });
    } catch (e) {
      setBusy(false);
      Alert.alert('Could not add student', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  return (
    <Screen title="Add a student" subtitle="Create a student and get their sign-in code to share." back>
      <View style={styles.finRow}>
        <WavingFin size={140} routine={['wave', 'proud', 'lookAt']} />
      </View>
      <Card padded style={{ gap: 12 }}>
        <T size={14} weight="bold" color={t.subtext}>
          CHILD&apos;S FIRST NAME
        </T>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Sam"
          placeholderTextColor={t.subtext}
          autoFocus
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={add}
          style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
        />
        <T size={13} color={t.subtext}>
          They&apos;ll get a code like <T weight="heavy">T01{name.trim().slice(0, 2).toUpperCase() || 'YG'}22</T> to
          sign in on any iPad — no password.
        </T>
      </Card>
      <View style={{ height: 22 }} />
      <BigButton label={busy ? 'Adding…' : 'Create student'} icon="plus" onPress={add} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  finRow: { alignItems: 'center', marginBottom: 10 },
  input: { fontSize: 24, fontWeight: '700', borderWidth: 2, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 16 },
});
