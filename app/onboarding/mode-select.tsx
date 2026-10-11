import { useRouter } from 'expo-router';
import { View } from 'react-native';

import {
  Bubble,
  Decor,
  DText,
  FinArt,
  OnboardingCanvas,
  SelectCard,
  TextLink,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { RunawayButton } from '@/components/onboarding/onboarding-animations';
import { BV } from '@/constants/onboarding-theme';
import { OnboardingMode, useOnboarding } from '@/contexts/onboarding-context';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 1890, y: 200, r: 340 },
    { t: 'circle', x: 110, y: 1340, r: 330 },
    { t: 'star', x: 188, y: 378, size: 65, color: BV.purple, rot: -10 },
    { t: 'dot', x: 132, y: 878, d: 36, color: BV.coral },
    { t: 'dot', x: 1918, y: 688, d: 42, color: BV.success },
    { t: 'star', x: 1830, y: 1272, size: 55, color: BV.gold, rot: 10 },
  ],
  port: [
    { t: 'circle', x: 1400, y: 210, r: 320 },
    { t: 'circle', x: 90, y: 1740, r: 340 },
    { t: 'star', x: 145, y: 480, size: 65, color: BV.purple, rot: -10 },
    { t: 'dot', x: 1405, y: 937, d: 42, color: BV.success },
    { t: 'dot', x: 117, y: 1200, d: 36, color: BV.coral },
    { t: 'star', x: 1378, y: 1683, size: 55, color: BV.gold, rot: 10 },
  ],
};

const MODES: { value: OnboardingMode; ages: string; title: string; desc: string; color: string }[] = [
  {
    value: 'young',
    ages: '4–7',
    title: 'Little Voices',
    desc: 'Huge buttons, simple games and lots of cheering.',
    color: BV.primary,
  },
  {
    value: 'older',
    ages: '8–12',
    title: 'Big Voices',
    desc: 'Cooler challenges, streaks and progress to beat.',
    color: BV.purple,
  },
];

// Step 4 — mode, pre-selected from the age picked on the previous step.
export default function ModeSelectScreen() {
  return (
    <OnboardingCanvas step="mode-select" decor={DECOR}>
      <ModeBody />
    </OnboardingCanvas>
  );
}

function ModeBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('mode');
  const { mode, setMode } = useOnboarding();
  const next = () => router.push('/onboarding/mic-check');

  const L = landscape
    ? {
        cards: MODES.map((_, i) => ({ x: [253, 1045][i], y: 527 })),
        w: 704,
        h: 643,
        badge: { d: 172, cy: 145 },
        title: 295,
        desc: 362,
        check: { dx: -50, dy: 46 },
      }
    : {
        cards: MODES.map((_, i) => ({ x: 165, y: [540, 1083][i] })),
        w: 1170,
        h: 485,
        badge: { d: 160, cy: 135 },
        title: 270,
        desc: 345,
        check: { dx: -88, dy: 45 },
      };

  return (
    <>
      {landscape ? (
        <Bubble x={548} y={233} w={904} h={185} text="Which mode fits you best?" />
      ) : (
        <Bubble x={297} y={250} w={906} h={187} text="Which mode fits you best?" />
      )}
      {MODES.map((m, i) => (
        <SelectCard
          spin
          key={m.value}
          x={L.cards[i].x}
          y={L.cards[i].y}
          w={L.w}
          h={L.h}
          label={`${m.title}, ages ${m.ages}. ${m.desc}`}
          selected={mode === m.value}
          onPress={() => setMode(m.value)}
          check={L.check}>
          <View
            style={[
              box(L.w / 2 - L.badge.d / 2, L.badge.cy - L.badge.d / 2, L.badge.d, L.badge.d),
              { borderRadius: L.badge.d * s, backgroundColor: m.color, alignItems: 'center', justifyContent: 'center' },
            ]}>
            <DText size={57} font="title" color={BV.white}>
              {m.ages}
            </DText>
          </View>
          <View style={box(0, L.title - 45, L.w, 90)}>
            <DText size={64} font="title" align="center">
              {m.title}
            </DText>
          </View>
          <View style={box(landscape ? 70 : 60, L.desc - 30, L.w - (landscape ? 140 : 120), 110)}>
            <DText size={34} color={BV.subtext} align="center" lineHeight={38}>
              {m.desc}
            </DText>
          </View>
        </SelectCard>
      ))}
      {landscape ? (
        <>
          <FinArt pose="idle" cx={244} bottom={1385} width={237} jaw={jaw} />
          <RunawayButton
            label="Continue"
            isValid={!!mode}
            onValidPress={next}
            hint="Pick a mode!"
            x={685}
            y={1255}
            w={630}
            h={143}
          />
          <TextLink label="Back" onPress={() => router.back()} cx={1000} cy={1445} />
        </>
      ) : (
        <>
          <FinArt pose="idle" cx={163} bottom={1885} width={216} jaw={jaw} />
          <RunawayButton
            label="Continue"
            isValid={!!mode}
            onValidPress={next}
            hint="Pick a mode!"
            x={435}
            y={1670}
            w={628}
            h={155}
          />
          <TextLink label="Back" onPress={() => router.back()} cx={750} cy={1885} />
        </>
      )}
    </>
  );
}
