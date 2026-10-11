import { useRouter } from 'expo-router';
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
  TextLink,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { AUTH_DECOR } from '@/components/onboarding/auth-decor';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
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
  const { landscape } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('login');
  const { setAuthSession } = useOnboarding();
  const passwordRef = useRef<TextInput>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [focus, setFocus] = useState<'text' | 'password' | null>(null);
  const mood = focus === 'password' ? 'shy' : focus === 'text' ? 'watch' : 'idle';
  const watch = () => ({
    onFocus: () => setFocus('text'),
    onBlur: () => setFocus(null),
  });
  const shy = { onFocus: () => setFocus('password'), onBlur: () => setFocus(null) };
  const errors = { username: usernameError(username), password: passwordError(password) };
  const message = submitted ? (errors.username ?? errors.password) : null;

  /** Validates and records the session; on success the button dissolves and the flow advances. */
  const submit = (): boolean => {
    setSubmitted(true);
    if (errors.username || errors.password) return false;
    // TODO: real auth
    setAuthSession({ kind: 'login', username: username.trim() });
    return true;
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
      <TextLink
        label="Forgot password?"
        // TODO: real auth — password reset flow.
        onPress={() => {}}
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
        onPress={() => router.push('/onboarding/who-are-you')}
        box={box(L.col.x, L.button, L.col.w, 140)}
      />
    </>
  );
}
