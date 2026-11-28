import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, TextInput, View } from 'react-native';

import {
  BackArrow,
  CheckCircleIcon,
  DText,
  Field,
  FinArt,
  GradientButton,
  OnboardingCanvas,
  Ring,
  TextLink,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { AUTH_DECOR } from '@/components/onboarding/auth-decor';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import {
  Account,
  authenticate,
  authenticateStudent,
  getAccountByUsername,
  Student,
  updateAccountPassword,
} from '@/lib/accounts/store';
import { signInAccount, signInChild } from '@/lib/accounts/session';
import { passwordError, USERNAME_MAX_LENGTH, usernameError } from '@/lib/onboarding/auth-validation';

// Log In (reached only from the auth chooser). TODO: real auth — this only validates the
// username/password shape and sets a local session flag; nothing is checked against a server.
export default function LoginScreen() {
  return (
    <OnboardingCanvas decor={AUTH_DECOR}>
      <LoginBody />
    </OnboardingCanvas>
  );
}

function LoginBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('login');
  const { setAuthSession } = useOnboarding();
  const passwordRef = useRef<TextInput>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const authed = useRef<Account | null>(null);
  const authedStudent = useRef<Student | null>(null);
  const [focus, setFocus] = useState<'text' | 'password' | null>(null);
  const mood = focus === 'password' ? 'shy' : focus === 'text' ? 'watch' : 'idle';
  const watch = () => ({
    onFocus: () => setFocus('text'),
    onBlur: () => setFocus(null),
  });
  const shy = { onFocus: () => setFocus('password'), onBlur: () => setFocus(null) };
  const errors = { username: usernameError(username), password: passwordError(password) };
  const message = submitted ? (errors.username ?? errors.password ?? authError) : null;

  /** Validates shape, then checks the username + password against local accounts. On success we
   *  sign in (persisted) and the button advances to that account's home. */
  const submit = (): boolean => {
    setSubmitted(true);
    setAuthError(null);
    if (errors.username || errors.password) return false;
    const account = authenticate(username, password);
    if (account) {
      setAuthSession({ kind: 'login', username: username.trim() });
      signInAccount(account, remember);
      authed.current = account;
      authedStudent.current = null;
      return true;
    }
    // Students sign in with the username + one-time password their therapist gave them.
    const student = authenticateStudent(username, password);
    if (student) {
      authedStudent.current = student;
      authed.current = null;
      // Only sign in now if they've set their own password; otherwise force the change first.
      if (!student.mustChangePassword) signInChild(student);
      return true;
    }
    setAuthError("That username or password isn't right.");
    return false;
  };

  const goHome = () => {
    if (authed.current) {
      router.replace(authed.current.role === 'therapist' ? '/therapist' : '/parent');
      return;
    }
    const student = authedStudent.current;
    if (!student) return;
    if (student.mustChangePassword) {
      router.replace({ pathname: '/onboarding/new-password', params: { studentId: student.id, name: student.name } });
    } else {
      router.replace('/home');
    }
  };

  // On-device reset: confirm the username exists, then set a new password right here.
  const forgotPassword = () => {
    Alert.prompt('Reset password', 'Enter your username:', (u) => {
      const acct = getAccountByUsername((u ?? '').trim());
      if (!acct) {
        Alert.alert('Not found', "We couldn't find that username on this device.");
        return;
      }
      Alert.prompt(
        'New password',
        'At least 6 characters:',
        (p) => {
          if ((p ?? '').length < 6) {
            Alert.alert('Too short', 'Passwords need at least 6 characters.');
            return;
          }
          updateAccountPassword(acct.id, p!);
          Alert.alert('Done!', 'Your password was reset. You can log in now.');
        },
        'secure-text'
      );
    });
  };

  const L = landscape
    ? { col: { x: 1000, w: 880 }, title: 300, username: 470, password: 690, forgot: 910, error: 990, button: 1060 }
    : { col: { x: 235, w: 1030 }, title: 810, username: 980, password: 1200, forgot: 1420, error: 1505, button: 1580 };

  return (
    <>
      <BackArrow onPress={() => router.back()} />
      {landscape ? (
        <>
          <Ring cx={520} cy={760} outer={330} inner={258} />
          <FinArt pose={mood === 'shy' ? 'shy' : 'idle'} cx={525} bottom={980} width={360} jaw={jaw} />
        </>
      ) : (
        <>
          <Ring cx={750} cy={530} outer={240} inner={188} />
          <FinArt pose={mood === 'shy' ? 'shy' : 'idle'} cx={752} bottom={690} width={262} jaw={jaw} />
        </>
      )}
      <View style={box(L.col.x, L.title, L.col.w, 140)}>
        <DText size={110} font="title" align={landscape ? 'left' : 'center'}>
          Log In
        </DText>
      </View>
      <Field
        x={L.col.x}
        y={L.username}
        w={L.col.w}
        label="Username"
        value={username}
        onChangeText={setUsername}
        {...watch()}
        placeholder="Your username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        maxLength={USERNAME_MAX_LENGTH}
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={submitted && !!errors.username}
      />
      <Field
        x={L.col.x}
        y={L.password}
        w={L.col.w}
        label="Password"
        inputRef={passwordRef}
        value={password}
        onChangeText={setPassword}
        {...shy}
        placeholder="6+ characters"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={() => submit()}
        error={submitted && !!errors.password}
      />
      <Pressable
        onPress={() => setRemember((r) => !r)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: remember }}
        accessibilityLabel="Remember me"
        style={box(L.col.x, L.forgot - 30, 560, 64)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 * s }}>
          {remember ? (
            <CheckCircleIcon size={48 * s} color={BV.primary} strokeWidth={2.6} />
          ) : (
            <View
              style={{
                width: 44 * s,
                height: 44 * s,
                borderRadius: 22 * s,
                borderWidth: 3 * s,
                borderColor: BV.subtext,
              }}
            />
          )}
          <DText size={34} color={BV.subtext}>
            Remember me
          </DText>
        </View>
      </Pressable>
      <TextLink
        label="Forgot password?"
        onPress={forgotPassword}
        cx={L.col.x + L.col.w - 170}
        cy={L.forgot}
        color={BV.primary}
        size={34}
      />
      {message ? (
        <View style={box(L.col.x, L.error - 25, L.col.w, 50)}>
          <DText size={32} color={BV.coral} align={landscape ? 'left' : 'center'}>
            {message}
          </DText>
        </View>
      ) : null}
      <GradientButton
        label="Log In"
        validate={submit}
        onPress={goHome}
        box={box(L.col.x, L.button, L.col.w, 140)}
      />
    </>
  );
}
