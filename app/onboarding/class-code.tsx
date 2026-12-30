import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { Decor, FinArt, OnboardingCanvas, TextLink, useCanvas } from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { ClassCodeStep } from '@/components/onboarding/launch-and-classcode';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { findClassCloud, studentByCodeCloud } from '@/lib/accounts/cloud';
import { signInCloudStudent } from '@/lib/accounts/session';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 120, y: 180, r: 280 },
    { t: 'circle', x: 1900, y: 1400, r: 350 },
    { t: 'star', x: 1858, y: 365, size: 65, color: BV.coral, rot: 10 },
    { t: 'star', x: 162, y: 703, size: 55, color: BV.gold, rot: -10 },
    { t: 'dot', x: 1757, y: 907, d: 40, color: BV.purple },
    { t: 'dot', x: 248, y: 1405, d: 36, color: BV.success },
  ],
  port: [
    { t: 'circle', x: 100, y: 170, r: 290 },
    { t: 'circle', x: 1400, y: 1880, r: 350 },
    { t: 'star', x: 1375, y: 583, size: 65, color: BV.coral, rot: 10 },
    { t: 'star', x: 140, y: 560, size: 55, color: BV.gold, rot: -10 },
    { t: 'dot', x: 1361, y: 1258, d: 40, color: BV.purple },
    { t: 'dot', x: 330, y: 1905, d: 36, color: BV.success },
  ],
};

// Student class code (optional). OTP-style entry auto-verifies on the 5th character; skipping
// goes straight to the finish — the code can be added later from Profile.
export default function ClassCodeScreen() {
  return (
    <OnboardingCanvas step="class-code" decor={DECOR}>
      <ClassCodeBody />
    </OnboardingCanvas>
  );
}

function ClassCodeBody() {
  const router = useRouter();
  const { landscape } = useCanvas();
  const { connectToTherapist, setUsername } = useOnboarding();
  const { jaw } = useFinLine('class_code');

  // Returning kids who made their own account (no therapist) sign back in with just their K-code.
  const logInWithCode = () =>
    Alert.prompt(
      'Log in with your code',
      'Type your own login code (it starts with K).',
      (raw) => {
        const code = (raw || '').trim().toUpperCase();
        if (!code) return;
        void (async () => {
          const stu = await studentByCodeCloud(code);
          if (!stu) {
            Alert.alert('Hmm, that code isn’t right', 'Check the code and try again.');
            return;
          }
          signInCloudStudent({ id: stu.id, name: stu.name, studentCode: stu.studentCode, classCode: stu.classCode });
          if (stu.name) setUsername(stu.name);
          router.replace('/home');
        })();
      },
      'plain-text'
    );

  return (
    <>
      <FinArt pose="idle" cx={landscape ? 255 : 185} bottom={landscape ? 1330 : 1760} width={landscape ? 243 : 231} jaw={jaw} />
      <ClassCodeStep
        onVerified={(code) => {
          void (async () => {
            const cls = await findClassCloud(code);
            connectToTherapist(code, cls?.therapistName ?? undefined);
            router.push('/onboarding/student-code');
          })();
        }}
        onSkip={() => router.push('/onboarding/all-set')}
      />
      <TextLink
        label="I already have my own code"
        onPress={logInWithCode}
        cx={landscape ? 1000 : 750}
        cy={landscape ? 1345 : 1795}
        color={BV.primary}
      />
      <TextLink label="Back" onPress={() => router.back()} cx={landscape ? 1000 : 750} cy={landscape ? 1415 : 1862} />
    </>
  );
}
