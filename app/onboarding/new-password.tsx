// First sign-in for a student: they arrive here from Log In when their account still has the
// one-time password their therapist gave them. They pick their own password; we save it, clear the
// must-change flag, sign them in as a child, and send them to the games.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';

import {
  BackArrow,
  DText,
  Field,
  FinArt,
  GradientButton,
  OnboardingCanvas,
  Ring,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { AUTH_DECOR } from '@/components/onboarding/auth-decor';
import { BV } from '@/constants/onboarding-theme';
import { signInChild } from '@/lib/accounts/session';
import { getStudentById, updateStudentPassword } from '@/lib/accounts/store';
import { passwordError } from '@/lib/onboarding/auth-validation';

export default function NewPasswordScreen() {
  return (
    <OnboardingCanvas decor={AUTH_DECOR}>
      <NewPasswordBody />
    </OnboardingCanvas>
  );
}

function NewPasswordBody() {
  const router = useRouter();
  const { landscape } = useCanvas();
  const box = useBox();
  const { studentId, name } = useLocalSearchParams<{ studentId: string; name?: string }>();
  const confirmRef = useRef<TextInput>(null);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const message = submitted
    ? passwordError(pw) ?? (pw !== confirm ? 'Those passwords don’t match' : null) ?? err
    : null;

  const submit = (): boolean => {
    setSubmitted(true);
    setErr(null);
    if (passwordError(pw)) return false;
    if (pw !== confirm) return false;
    const sid = String(studentId || '');
    const student = sid ? getStudentById(sid) : null;
    if (!sid || !student) {
      setErr('Something went wrong — please sign in again.');
      return false;
    }
    updateStudentPassword(sid, pw);
    const updated = getStudentById(sid) ?? student;
    signInChild(updated);
    return true;
  };

  const L = landscape
    ? { col: { x: 1000, w: 880 }, title: 280, sub: 430, pw: 560, confirm: 780, error: 1000, button: 1070 }
    : { col: { x: 235, w: 1030 }, title: 740, sub: 920, pw: 1060, confirm: 1280, error: 1500, button: 1580 };

  return (
    <>
      <BackArrow onPress={() => router.back()} />
      {landscape ? (
        <>
          <Ring cx={520} cy={760} outer={330} inner={258} />
          <FinArt pose="idle" cx={525} bottom={980} width={360} />
        </>
      ) : (
        <>
          <Ring cx={750} cy={530} outer={240} inner={188} />
          <FinArt pose="idle" cx={752} bottom={690} width={262} />
        </>
      )}
      <View style={box(L.col.x, L.title, L.col.w, 150)}>
        <DText size={92} font="title" align={landscape ? 'left' : 'center'}>
          Create your password
        </DText>
      </View>
      <View style={box(L.col.x, L.sub, L.col.w, 110)}>
        <DText size={36} color={BV.subtext} align={landscape ? 'left' : 'center'}>
          Hi {name || 'there'}! Pick a password only you know — you&apos;ll use it to sign in from now on.
        </DText>
      </View>
      <Field
        x={L.col.x}
        y={L.pw}
        w={L.col.w}
        label="New password"
        value={pw}
        onChangeText={setPw}
        placeholder="6+ characters"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        error={submitted && !!passwordError(pw)}
      />
      <Field
        x={L.col.x}
        y={L.confirm}
        w={L.col.w}
        label="Confirm password"
        inputRef={confirmRef}
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Type it again"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={() => submit()}
        error={submitted && confirm.length > 0 && pw !== confirm}
      />
      {message ? (
        <View style={box(L.col.x, L.error - 25, L.col.w, 50)}>
          <DText size={32} color={BV.coral} align={landscape ? 'left' : 'center'}>
            {message}
          </DText>
        </View>
      ) : null}
      <GradientButton
        label="Save & play"
        validate={submit}
        onPress={() => router.replace('/home')}
        box={box(L.col.x, L.button, L.col.w, 140)}
      />
    </>
  );
}
