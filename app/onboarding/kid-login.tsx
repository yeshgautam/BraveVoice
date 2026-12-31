import { useRouter } from 'expo-router';

import { Decor, FinArt, OnboardingCanvas, TextLink, useCanvas } from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { StudentCodeStep } from '@/components/onboarding/launch-and-classcode';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { studentByCodeCloud } from '@/lib/accounts/cloud';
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

// Kid Log In — a real code-entry screen (not a popup). A kid types their own student code
// (therapist-issued T-code, or their own K-code) and signs straight in to the home screen.
export default function KidLoginScreen() {
  return (
    <OnboardingCanvas decor={DECOR}>
      <KidLoginBody />
    </OnboardingCanvas>
  );
}

function KidLoginBody() {
  const router = useRouter();
  const { landscape } = useCanvas();
  const { connectToTherapist, setUsername, setRole } = useOnboarding();
  const { jaw } = useFinLine('class_code');

  // A brand-new kid with no code starts the self-serve flow (ends by minting their own K-code).
  const newKid = () => {
    setRole('child');
    router.push('/onboarding/name-age');
  };

  return (
    <>
      <FinArt pose="idle" cx={landscape ? 255 : 185} bottom={landscape ? 1330 : 1760} width={landscape ? 243 : 231} jaw={jaw} />
      <StudentCodeStep
        onVerified={(code) => {
          void (async () => {
            const stu = await studentByCodeCloud(code);
            if (!stu) {
              router.replace('/home');
              return;
            }
            signInCloudStudent({ id: stu.id, name: stu.name, studentCode: stu.studentCode, classCode: stu.classCode });
            if (stu.classCode) connectToTherapist(stu.classCode, stu.therapistName ?? undefined);
            if (stu.name) setUsername(stu.name);
            router.replace('/home');
          })();
        }}
      />
      <TextLink
        label="New here? Make my own code"
        onPress={newKid}
        cx={landscape ? 1000 : 750}
        cy={landscape ? 1345 : 1792}
        color={BV.primary}
      />
      <TextLink label="Back" onPress={() => router.back()} cx={landscape ? 1000 : 750} cy={landscape ? 1415 : 1862} />
    </>
  );
}
