import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  Decor,
  DText,
  FinArt,
  GradientButton,
  HandHeartIcon,
  OnboardingCanvas,
  TextLink,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { BV } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 110, y: 250, r: 330 },
    { t: 'circle', x: 1880, y: 1340, r: 360 },
    { t: 'star', x: 1730, y: 335, size: 65, color: BV.success, rot: 10 },
    { t: 'dot', x: 1903, y: 762, d: 42, color: BV.coral },
    { t: 'star', x: 290, y: 905, size: 60, color: BV.gold, rot: -10 },
    { t: 'dot', x: 132, y: 1288, d: 36, color: BV.purple },
  ],
  port: [
    { t: 'circle', x: 120, y: 300, r: 300 },
    { t: 'circle', x: 1400, y: 1800, r: 350 },
    { t: 'star', x: 1350, y: 612, size: 65, color: BV.success, rot: 10 },
    { t: 'dot', x: 1376, y: 1053, d: 42, color: BV.coral },
    { t: 'dot', x: 132, y: 1697, d: 36, color: BV.purple },
  ],
};

function initials(name: string): string {
  return name
    .replace(/^(Ms|Mr|Mrs|Dr|Mx)\.?\s+/i, (m) => `${m[0]} `)
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

// Step 6 — confirmation after a class code connects.
export default function ClassCodeConnectedScreen() {
  return (
    <OnboardingCanvas step="class-code-connected" decor={DECOR}>
      <ConnectedBody />
    </OnboardingCanvas>
  );
}

function ConnectedBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('connected');
  const { therapistName, username } = useOnboarding();
  const therapist = therapistName ?? 'Your therapist';
  const nickname = username.trim() || 'You';

  const L = landscape
    ? { cx: 1000, title: 260, sub: 360, cy: 658, left: 688, right: 1312, r: 155, connector: 115, names: 860, card: { x: 488, y: 932, w: 1024, h: 248 }, line1: 60, line2: 127, button: { x: 685, y: 1248, w: 630, h: 145 }, back: 1442 }
    : { cx: 750, title: 318, sub: 432, cy: 820, left: 440, right: 1060, r: 160, connector: 122, names: 1033, card: { x: 165, y: 1158, w: 1170, h: 290 }, line1: 69, line2: 145, button: { x: 435, y: 1597, w: 628, h: 156 }, back: 1823 };
  const ring = 22;

  const avatar = (cx: number, ringColor: string, content: React.ReactNode) => (
    <View
      style={[
        box(cx - L.r, L.cy - L.r, L.r * 2, L.r * 2),
        styles.center,
        { borderRadius: L.r * s, borderWidth: ring * s, borderColor: ringColor, backgroundColor: BV.white },
      ]}>
      {content}
    </View>
  );

  // Three short dashes on each side of the connector badge.
  const dashes = (fromX: number) =>
    [0, 1, 2].map((i) => (
      <View
        key={`${fromX}-${i}`}
        style={[box(fromX + i * 25, L.cy - 4, 15, 8), { borderRadius: 4 * s, backgroundColor: BV.primary }]}
      />
    ));
  const gapStart = L.left + L.r + 30;
  const gapEnd = L.right - L.r - 30;

  return (
    <>
      <View style={box(0, L.title - 65, landscape ? 2000 : 1500, 130)}>
        <DText size={88} font="title" align="center">
          You&apos;re connected!
        </DText>
      </View>
      <View style={box(0, L.sub - 28, landscape ? 2000 : 1500, 56)}>
        <DText size={37} color={BV.body} align="center">
          {therapist} can now cheer you on and send new practice games.
        </DText>
      </View>

      {avatar(
        L.left,
        BV.gold,
        <DText size={73} font="title" color={BV.goldInk}>
          {initials(therapist)}
        </DText>
      )}
      {avatar(L.right, BV.border, null)}
      <FinArt pose="clap" cx={L.right} bottom={L.cy + 98} width={170} jaw={jaw} />
      {dashes(gapStart)}
      {dashes(gapEnd - 65)}
      <View
        style={[
          box(L.cx - L.connector / 2, L.cy - L.connector / 2, L.connector, L.connector),
          styles.center,
          { borderRadius: L.connector * s, backgroundColor: BV.success },
        ]}>
        <HandHeartIcon size={L.connector * 0.55 * s} color={BV.white} />
      </View>

      <View style={box(L.left - 250, L.names - 28, 500, 56)}>
        <DText size={37} font="title" align="center" numberOfLines={1}>
          {therapist}
        </DText>
      </View>
      <View style={box(L.right - 250, L.names - 28, 500, 56)}>
        <DText size={37} font="title" align="center" numberOfLines={1}>
          {nickname}
        </DText>
      </View>

      <View style={[box(L.card.x, L.card.y, L.card.w, L.card.h), styles.card, { borderRadius: 70 * s, borderWidth: 4 * s }]}>
        <View style={box(44, L.line1 - 25, L.card.w - 88, 50)}>
          <DText size={33}>Your therapist sees your practice progress.</DText>
        </View>
        <View style={box(44, L.line2 - 25, L.card.w - 88, 50)}>
          <DText size={33}>They never see your real name or any recordings.</DText>
        </View>
      </View>

      <GradientButton
        label="Continue"
        onPress={() => router.push('/onboarding/all-set')}
        box={box(L.button.x, L.button.y, L.button.w, L.button.h)}
      />
      <TextLink label="Back" onPress={() => router.back()} cx={L.cx} cy={L.back} />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: BV.white,
    borderColor: BV.border,
  },
});
