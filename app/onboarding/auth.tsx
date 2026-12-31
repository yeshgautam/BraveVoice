import { useRouter } from 'expo-router';
import { View } from 'react-native';

import {
  DText,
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

// Auth chooser — sits between Welcome and the numbered flow (no progress dots). Grown-ups log
// in or sign up; kids skip auth entirely with a student code.
export default function AuthChooserScreen() {
  return (
    <OnboardingCanvas decor={AUTH_DECOR}>
      <AuthChooserBody />
    </OnboardingCanvas>
  );
}

function AuthChooserBody() {
  const router = useRouter();
  const { landscape } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('auth');

  // Both open the same real role-select screen (Therapist / Parent / Kid) — no popups. The mode
  // decides where each role goes next (sign in vs. create account / make a kid code).
  const logIn = () => router.push('/onboarding/who-are-you?mode=login');
  const signUp = () => router.push('/onboarding/who-are-you?mode=signup');
  const code = () => router.push('/onboarding/class-code');

  if (landscape) {
    return (
      <>
        <Ring cx={560} cy={760} outer={360} inner={282} />
        <FinArt pose="wave" cx={565} bottom={1000} width={396} bounce jaw={jaw} />
        <View style={box(1080, 360, 820, 150)}>
          <DText size={130} font="title">
            Welcome!
          </DText>
        </View>
        <View style={box(1080, 525, 760, 110)}>
          <DText size={38} color={BV.body} lineHeight={46}>
            {'Grown-ups start here —\nkids can jump in with a code'}
          </DText>
        </View>
        <GradientButton label="Log In" onPress={logIn} box={box(1080, 680, 627, 135)} />
        <GradientButton label="Sign Up" variant="green" onPress={signUp} box={box(1080, 850, 627, 135)} />
        <TextLink label="I have a student code" onPress={code} cx={1393} cy={1065} color={BV.primary} />
      </>
    );
  }

  return (
    <>
      <Ring cx={750} cy={640} outer={330} inner={258} />
      <FinArt pose="wave" cx={754} bottom={860} width={360} bounce jaw={jaw} />
      <View style={box(0, 1030, 1500, 150)}>
        <DText size={130} font="title" align="center">
          Welcome!
        </DText>
      </View>
      <View style={box(220, 1190, 1060, 60)}>
        <DText size={38} color={BV.body} align="center">
          Grown-ups start here — kids can jump in with a code
        </DText>
      </View>
      <GradientButton label="Log In" onPress={logIn} box={box(435, 1320, 628, 140)} />
      <GradientButton label="Sign Up" variant="green" onPress={signUp} box={box(435, 1495, 628, 140)} />
      <TextLink label="I have a student code" onPress={code} cx={750} cy={1715} color={BV.primary} />
    </>
  );
}
