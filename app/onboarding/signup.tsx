import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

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
import { useFinLine } from '@/components/onboarding/fin-voice';
import { AUTH_DECOR } from '@/components/onboarding/auth-decor';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { cloudSignUp } from '@/lib/accounts/cloud';
import { signInCloudProfile } from '@/lib/accounts/session';
import { getAccountByUsername } from '@/lib/accounts/store';
import { passwordError, USERNAME_MAX_LENGTH, usernameError } from '@/lib/onboarding/auth-validation';

// Sign Up for parents & therapists (reached only from the auth chooser). TODO: real auth — this
// only validates input shape and sets a local session flag; no account is created.
export default function SignupScreen() {
  return (
    <OnboardingCanvas decor={AUTH_DECOR}>
      <SignupBody />
    </OnboardingCanvas>
  );
}

function SignupBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('signup');
  const { setAuthSession } = useOnboarding();
  const [signupRole, setSignupRole] = useState<'parent' | 'therapist'>('parent');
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
  const [takenError, setTakenError] = useState<string | null>(null);
  const errors = {
    username: usernameError(username),
    password: passwordError(password),
  };
  const message = submitted ? (errors.username ?? errors.password ?? takenError) : null;

  /** Validates the shape + that the username is free, then carries the credentials to who-are-you,
   *  where the real account is created once the grown-up picks parent/therapist. */
  const submit = (): boolean => {
    setSubmitted(true);
    setTakenError(null);
    if (errors.username || errors.password) return false;
    if (getAccountByUsername(username)) {
      setTakenError('That username is already taken.');
      return false;
    }
    setAuthSession({ kind: 'signup', username: username.trim(), password });
    return true;
  };

  // Create the grown-up account now, using the role picked on the toggle above.
  const createAccount = async () => {
    const grownRole = signupRole;
    try {
      const profile = await cloudSignUp(grownRole, username.trim(), password, username.trim());
      signInCloudProfile(profile);
      router.replace(grownRole === 'parent' ? '/parent' : '/therapist');
    } catch (e) {
      setTakenError(e instanceof Error ? e.message : 'Could not create your account. Please try again.');
    }
  };

  const L = landscape
    ? { col: { x: 1000, w: 880 }, title: 200, username: 450, helper: 660, password: 710, note: 930, error: 1060, button: 1110 }
    : { col: { x: 235, w: 1030 }, title: 630, username: 880, helper: 1090, password: 1150, note: 1370, error: 1505, button: 1560 };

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
          <Ring cx={750} cy={360} outer={205} inner={160} />
          <FinArt pose={mood === 'shy' ? 'shy' : 'idle'} cx={752} bottom={500} width={226} jaw={jaw} />
        </>
      )}
      <View style={box(L.col.x, L.title, L.col.w, 230)}>
        <DText size={98} font="title" lineHeight={108} align={landscape ? 'left' : 'center'}>
          {'Make a\nBraveVoice Account'}
        </DText>
      </View>
      <Field
        x={L.col.x}
        y={L.username}
        w={L.col.w}
        h={115}
        label="Username"
        value={username}
        onChangeText={setUsername}
        {...watch()}
        placeholder="Pick a username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        maxLength={USERNAME_MAX_LENGTH}
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={submitted && !!errors.username}
      />
      <View style={box(L.col.x + 20, L.helper - 22, L.col.w - 40, 44)}>
        <DText size={30} color={BV.subtext} align={landscape ? 'left' : 'center'}>
          No real names needed — pick anything fun!
        </DText>
      </View>
      <Field
        x={L.col.x}
        y={L.password}
        w={L.col.w}
        h={115}
        label="Password"
        inputRef={passwordRef}
        value={password}
        onChangeText={setPassword}
        {...shy}
        placeholder="6+ characters"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={() => submit()}
        error={submitted && !!errors.password}
      />
      <View
        style={[
          box(L.col.x, L.note, L.col.w, 95),
          { flexDirection: 'row', backgroundColor: BV.noteFill, borderRadius: 48 * s, padding: 7 * s },
        ]}>
        {(['parent', 'therapist'] as const).map((r) => {
          const on = signupRole === r;
          return (
            <Pressable
              key={r}
              onPress={() => setSignupRole(r)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 42 * s,
                backgroundColor: on ? BV.primary : 'transparent',
              }}>
              <DText size={34} font={on ? 'semibold' : 'body'} color={on ? '#ffffff' : BV.body} align="center">
                {r === 'parent' ? "I'm a Parent" : "I'm a Therapist"}
              </DText>
            </Pressable>
          );
        })}
      </View>
      {message ? (
        <View style={box(L.col.x, L.error - 25, L.col.w, 50)}>
          <DText size={32} color={BV.coral} align={landscape ? 'left' : 'center'}>
            {message}
          </DText>
        </View>
      ) : null}
      <GradientButton
        label="Create Account"
        validate={submit}
        onPress={() => void createAccount()}
        dissolve={false}
        box={box(L.col.x, L.button, L.col.w, 140)}
      />
    </>
  );
}
