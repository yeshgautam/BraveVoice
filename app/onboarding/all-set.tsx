import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import {
  Decor,
  DText,
  FinArt,
  GradientButton,
  OnboardingCanvas,
  Ring,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { createStudent, findStudentByCode, findTherapistByClassCode } from '@/lib/accounts/store';
import { signInChild } from '@/lib/accounts/session';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'star', x: 365, y: 437, size: 70, color: BV.gold, rot: 10 },
    { t: 'star', x: 1655, y: 730, size: 60, color: BV.gold, rot: -10 },
    { t: 'star', x: 235, y: 1285, size: 55, color: BV.success },
    { t: 'dot', x: 1478, y: 175, d: 42, color: BV.primary },
    { t: 'dot', x: 585, y: 1318, d: 36, color: BV.purple },
  ],
  port: [
    { t: 'star', x: 290, y: 612, size: 70, color: BV.gold, rot: 10 },
    { t: 'star', x: 1290, y: 1023, size: 60, color: BV.gold, rot: -10 },
    { t: 'star', x: 176, y: 1725, size: 55, color: BV.success },
    { t: 'dot', x: 1258, y: 293, d: 42, color: BV.primary },
    { t: 'dot', x: 336, y: 1580, d: 36, color: BV.purple },
  ],
};

// Final step — celebration, then into the app.
export default function AllSetScreen() {
  return (
    <OnboardingCanvas step="all-set" decor={DECOR} backdrop={<ConfettiRain />}>
      <AllSetBody />
    </OnboardingCanvas>
  );
}

function AllSetBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('all_set');
  const { mode, username, age, classCode } = useOnboarding();
  const nickname = username.trim();
  const pills = ['25 free games', mode === 'older' ? 'Big Voices mode' : 'Little Voices mode', 'Private & safe'];

  const L = landscape
    ? {
        cx: 1000,
        width: 2000,
        title: 250,
        sub: 355,
        ring: { cy: 775, outer: 440, inner: 345 },
        fin: { bottom: 1005, w: 350 },
        pills: pills.map((_, i) => ({ x: [445, 825, 1205][i], y: 1077 })),
        pill: { w: 350, h: 111 },
        button: { x: 627, y: 1248, w: 746, h: 162 },
      }
    : {
        cx: 750,
        width: 1500,
        title: 315,
        sub: 432,
        ring: { cy: 1025, outer: 454, inner: 360 },
        fin: { bottom: 1265, w: 365 },
        pills: pills.map((_, i) => ({ x: 472, y: [1320, 1434, 1548][i] })),
        pill: { w: 555, h: 108 },
        button: { x: 377, y: 1728, w: 745, h: 162 },
      };

  return (
    <>
      <Ring cx={L.cx} cy={L.ring.cy} outer={L.ring.outer} inner={L.ring.inner} />
      <View style={box(0, L.title - 70, L.width, 140)}>
        <DText size={92} font="title" align="center" numberOfLines={1}>
          {nickname ? `You're all set, ${nickname}!` : "You're all set!"}
        </DText>
      </View>
      <View style={box(0, L.sub - 28, L.width, 56)}>
        <DText size={37} color={BV.body} align="center">
          Fin is warmed up and ready. Let&apos;s practise together!
        </DText>
      </View>
      <FinArt pose="dance" cx={L.cx} bottom={L.fin.bottom} width={L.fin.w * 1.08} jaw={jaw} />
      {pills.map((label, i) => (
        <View
          key={label}
          style={[
            box(L.pills[i].x, L.pills[i].y, L.pill.w, L.pill.h),
            styles.pill,
            { borderRadius: L.pill.h * s, borderWidth: 4 * s },
          ]}>
          <DText size={38} font="title">
            {label}
          </DText>
        </View>
      ))}
      <GradientButton
        label="Let's play!"
        variant="green"
        fontSize={57}
        onPress={() => {
          // If they entered their own student code, become that student (the one the therapist
          // added). Otherwise create a new student, linked to the therapist if they joined a class.
          const existing = classCode ? findStudentByCode(classCode) : null;
          let student = existing;
          if (!student) {
            const therapist = classCode ? findTherapistByClassCode(classCode) : null;
            student = createStudent({
              name: username || 'Me',
              age: age ?? null,
              classCode: therapist?.classCode ?? null,
              therapistAccountId: therapist?.id ?? null,
            }).student;
          }
          signInChild(student);
          router.replace('/home');
        }}
        box={box(L.button.x, L.button.y, L.button.w, L.button.h)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: BV.white,
    borderColor: BV.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
