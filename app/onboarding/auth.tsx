import { useRouter } from 'expo-router';
import { Alert, View } from 'react-native';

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
import { useOnboarding } from '@/contexts/onboarding-context';
import { studentByCodeCloud } from '@/lib/accounts/cloud';
import { signInCloudStudent } from '@/lib/accounts/session';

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
  const { setRole, setUsername, connectToTherapist } = useOnboarding();

  // A kid logs in with just their code (therapist-issued student code, or their own K-code).
  const kidLogin = () =>
    Alert.prompt(
      'Log in with your code',
      'Type your student code — the one from your therapist, or your own code.',
      (raw) => {
        const c = (raw || '').trim().toUpperCase();
        if (!c) return;
        void (async () => {
          const stu = await studentByCodeCloud(c);
          if (!stu) {
            Alert.alert('Hmm, that code isn’t right', 'Check the code and try again.');
            return;
          }
          signInCloudStudent({ id: stu.id, name: stu.name, studentCode: stu.studentCode, classCode: stu.classCode });
          if (stu.classCode) connectToTherapist(stu.classCode, stu.therapistName ?? undefined);
          if (stu.name) setUsername(stu.name);
          router.replace('/home');
        })();
      },
      'plain-text'
    );

  // "Log In" first asks who you are. Grown-ups use username + password; kids use a code.
  const logIn = () =>
    Alert.alert("Who's logging in?", undefined, [
      { text: 'Therapist', onPress: () => router.push('/onboarding/login') },
      { text: 'Parent', onPress: () => router.push('/onboarding/login') },
      { text: 'Kid', onPress: kidLogin },
      { text: 'Cancel', style: 'cancel' },
    ]);
  // "Sign Up" also asks who you are first. Grown-ups make a username + password; a kid goes
  // straight into kid setup and gets their own login code at the end (no username/password).
  const signUp = () =>
    Alert.alert('Who are you?', undefined, [
      { text: 'Therapist', onPress: () => { setRole('therapist'); router.push('/onboarding/signup'); } },
      { text: 'Parent', onPress: () => { setRole('parent'); router.push('/onboarding/signup'); } },
      { text: 'Kid', onPress: () => { setRole('child'); router.push('/onboarding/name-age'); } },
      { text: 'Cancel', style: 'cancel' },
    ]);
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
