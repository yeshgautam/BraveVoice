import { useRouter } from 'expo-router';

import { Decor, FinArt, OnboardingCanvas, TextLink, useCanvas } from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { StudentCodeStep } from '@/components/onboarding/launch-and-classcode';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { setStudentNicknameCloud, studentByCodeCloud } from '@/lib/accounts/cloud';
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

// Step 2 of joining: the student's own 9-character code. Signs them in (cross-device via the cloud)
// and then celebrates. Skipping plays as a code-less child on this device only.
export default function StudentCodeScreen() {
  return (
    <OnboardingCanvas step="class-code" decor={DECOR}>
      <StudentCodeBody />
    </OnboardingCanvas>
  );
}

function StudentCodeBody() {
  const router = useRouter();
  const { landscape } = useCanvas();
  const { classCode, connectToTherapist, username } = useOnboarding();
  const { jaw } = useFinLine('class_code');

  return (
    <>
      <FinArt pose="idle" cx={landscape ? 255 : 185} bottom={landscape ? 1330 : 1760} width={landscape ? 243 : 231} jaw={jaw} />
      <StudentCodeStep
        classCode={classCode}
        onVerified={(code) => {
          void (async () => {
            const stu = await studentByCodeCloud(code);
            if (stu) {
              signInCloudStudent(stu);
              connectToTherapist(classCode || stu.classCode || code, stu.therapistName ?? undefined);
              // Push the kid's chosen nickname (never a real name) to the cloud so the therapist sees it.
              void setStudentNicknameCloud(code, username);
            }
            router.push('/onboarding/class-code-connected');
          })();
        }}
        onSkip={() => router.push('/onboarding/all-set')}
      />
      <TextLink label="Back" onPress={() => router.back()} cx={landscape ? 1000 : 750} cy={landscape ? 1415 : 1862} />
    </>
  );
}
