import { useRouter } from 'expo-router';
import { SharedValue } from 'react-native-reanimated';
import { View } from 'react-native';

import {
  Bubble,
  Decor,
  DText,
  GradientButton,
  OnboardingCanvas,
  Ring,
  useBox,
  useCanvas,
  FinArt,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { BV } from '@/constants/onboarding-theme';

const GREETING = "Hi! I'm Fin!";

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 335, y: 265, r: 290 },
    { t: 'circle', x: 1815, y: 1340, r: 350 },
    { t: 'star', x: 215, y: 625, size: 70, color: BV.gold, rot: 10 },
    { t: 'star', x: 1010, y: 320, size: 50, color: BV.coral, rot: -10 },
    { t: 'star', x: 1888, y: 437, size: 60, color: BV.purple },
    { t: 'dot', x: 1727, y: 219, d: 40, color: BV.gold },
    { t: 'dot', x: 131, y: 1112, d: 34, color: BV.purple },
    { t: 'dot', x: 937, y: 1288, d: 46, color: BV.success },
  ],
  port: [
    { t: 'circle', x: 170, y: 210, r: 300 },
    { t: 'circle', x: 1400, y: 1830, r: 340 },
    { t: 'star', x: 188, y: 818, size: 70, color: BV.gold, rot: 10 },
    { t: 'star', x: 1318, y: 688, size: 55, color: BV.coral, rot: -10 },
    { t: 'star', x: 1377, y: 1287, size: 60, color: BV.purple },
    { t: 'dot', x: 131, y: 1405, d: 40, color: BV.success },
    { t: 'dot', x: 1308, y: 1498, d: 42, color: BV.gold },
  ],
};

// Step 1 — welcome. Fin dances (hop-spin, claps, waves) and says hi out loud.
export default function OnboardingWelcomeScreen() {
  const { jaw } = useFinLine('welcome');

  return (
    <OnboardingCanvas step="welcome" decor={DECOR}>
      <WelcomeBody jaw={jaw} />
    </OnboardingCanvas>
  );
}

function WelcomeBody({ jaw }: { jaw: SharedValue<number> }) {
  const router = useRouter();
  const { landscape } = useCanvas();
  const box = useBox();
  const start = () => router.push('/onboarding/auth');

  if (landscape) {
    return (
      <>
        <Ring cx={585} cy={880} outer={440} inner={345} />
        <FinArt cx={590} bottom={1160} width={450} pose="dance" jaw={jaw} />
        <Bubble x={570} y={393} w={480} h={175} text={GREETING} size={48} tail={0.21} />
        <View style={box(1085, 425, 880, 290)}>
          <DText size={108} font="title" lineHeight={135}>
            {'Welcome to\nBraveVoice'}
          </DText>
        </View>
        <View style={box(1085, 722, 800, 110)}>
          <DText size={38} color={BV.body} lineHeight={44}>
            A speech practice app that makes talking feel like a game. Ready to play?
          </DText>
        </View>
        <GradientButton label="Let's get started!" onPress={start} box={box(1085, 885, 627, 143)} />
      </>
    );
  }

  return (
    <>
      <Ring cx={750} cy={1025} outer={440} inner={345} />
      <View style={box(0, 245, 1500, 150)}>
        <DText size={108} font="title" align="center">
          Welcome to BraveVoice
        </DText>
      </View>
      <View style={box(220, 535, 1060, 110)}>
        <DText size={38} color={BV.body} align="center" lineHeight={46}>
          A speech practice app that makes talking feel like a game. Ready to play?
        </DText>
      </View>
      <FinArt cx={752} bottom={1325} width={450} pose="dance" jaw={jaw} />
      <Bubble x={880} y={733} w={480} h={167} text={GREETING} size={48} tail={0.21} />
      <GradientButton label="Let's get started!" onPress={start} box={box(435, 1532, 628, 163)} />
      <View style={box(0, 1745, 1500, 50)}>
        <DText size={27} color={BV.subtext} align="center">
          Made for ages 4–12 • Private by design
        </DText>
      </View>
    </>
  );
}
