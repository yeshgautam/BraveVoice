import { useRouter } from 'expo-router';
import { ReactNode } from 'react';
import { View } from 'react-native';

import {
  Bubble,
  Decor,
  Disc,
  DText,
  FinArt,
  HandHeartIcon,
  OnboardingCanvas,
  SelectCard,
  SmileIcon,
  TextLink,
  useBox,
  useCanvas,
  UsersIcon,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { RunawayButton } from '@/components/onboarding/onboarding-animations';
import { BV } from '@/constants/onboarding-theme';
import { OnboardingRole, useOnboarding } from '@/contexts/onboarding-context';
import { createAccount } from '@/lib/accounts/store';
import { signInAccount } from '@/lib/accounts/session';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 180, y: 180, r: 290 },
    { t: 'circle', x: 1890, y: 1400, r: 380 },
    { t: 'dot', x: 1745, y: 310, d: 36, color: BV.success },
    { t: 'star', x: 1828, y: 292, size: 70, color: BV.gold, rot: 8 },
    { t: 'dot', x: 1918, y: 762, d: 42, color: BV.coral },
    { t: 'star', x: 103, y: 907, size: 50, color: BV.purple, rot: -12 },
  ],
  port: [
    { t: 'circle', x: 190, y: 190, r: 280 },
    { t: 'circle', x: 1400, y: 1830, r: 340 },
    { t: 'dot', x: 1405, y: 1025, d: 40, color: BV.coral },
    { t: 'star', x: 103, y: 1228, size: 50, color: BV.purple, rot: -12 },
    { t: 'dot', x: 175, y: 1727, d: 36, color: BV.success },
  ],
};

const ROLES: {
  value: OnboardingRole;
  title: string;
  subtitle: string;
  chip: string;
  icon: (size: number) => ReactNode;
}[] = [
  {
    value: 'child',
    title: "I'm a Child",
    subtitle: "Let's play some games!",
    chip: BV.chipBlue,
    icon: (size) => <SmileIcon size={size} color={BV.primary} />,
  },
  {
    value: 'parent',
    title: "I'm a Parent",
    subtitle: 'Set up for my child',
    chip: BV.chipGold,
    icon: (size) => <UsersIcon size={size} color={BV.goldInk} />,
  },
  {
    value: 'therapist',
    title: "I'm a Therapist",
    subtitle: 'Connect my students',
    chip: BV.chipGreen,
    icon: (size) => <HandHeartIcon size={size} color={BV.successDark} />,
  },
];

// Step 2 — role. Children continue through the flow; parents and therapists go to their apps
// Welcome (their dashboards aren't part of this onboarding-only build).
export default function WhoAreYouScreen() {
  return (
    <OnboardingCanvas step="who-are-you" decor={DECOR}>
      <WhoBody />
    </OnboardingCanvas>
  );
}

function WhoBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('who');
  const { role, setRole, authSession } = useOnboarding();

  const next = () => {
    if (role === 'child') {
      router.push('/onboarding/name-age');
      return;
    }
    // Parent/therapist: create the real account from the pending sign-up, then sign in (persisted).
    const grownRole = role === 'parent' ? 'parent' : 'therapist';
    if (authSession?.kind === 'signup' && authSession.password) {
      try {
        const account = createAccount({
          role: grownRole,
          username: authSession.username,
          password: authSession.password,
          displayName: authSession.username,
        });
        signInAccount(account);
      } catch {
        // Username was taken between screens — send them to log in instead.
        router.replace('/onboarding/login');
        return;
      }
    }
    router.replace(grownRole === 'parent' ? '/parent' : '/therapist');
  };

  const chip = (cx: number, cy: number, bg: string, icon: ReactNode) => (
    <View
      style={[
        box(cx - 70, cy - 70, 140, 140),
        { borderRadius: 70 * s, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' },
      ]}>
      {icon}
    </View>
  );

  if (landscape) {
    const xs = [140, 737, 1335];
    return (
      <>
        <Disc cx={308} cy={438} r={220} />
        <FinArt pose="idle" cx={308} bottom={592} width={271} jaw={jaw} />
        <Bubble x={540} y={293} w={905} h={199} text="Who's using BraveVoice today?" />
        {ROLES.map((r, i) => (
          <SelectCard
            spin
            key={r.value}
            x={xs[i]}
            y={732}
            w={525}
            h={438}
            radius={60}
            label={`${r.title}. ${r.subtitle}`}
            selected={role === r.value}
            onPress={() => setRole(r.value)}
            check={{ dx: -50, dy: 46 }}>
            {chip(262, 120, r.chip, r.icon(64 * s))}
            <View style={box(0, 210, 525, 70)}>
              <DText size={54} font="title" align="center">
                {r.title}
              </DText>
            </View>
            <View style={box(0, 290, 525, 50)}>
              <DText size={31} color={BV.subtext} align="center">
                {r.subtitle}
              </DText>
            </View>
          </SelectCard>
        ))}
        <RunawayButton
          label="Continue"
          isValid={!!role}
          onValidPress={next}
          hint="Tap who's using BraveVoice!"
          x={685}
          y={1260}
          w={630}
          h={145}
        />
        <TextLink label="Back" onPress={() => router.back()} cx={1000} cy={1455} />
      </>
    );
  }

  const ys = [732, 1020, 1310];
  return (
    <>
      <Disc cx={315} cy={425} r={212} />
      <FinArt pose="idle" cx={315} bottom={572} width={266} jaw={jaw} />
      <Bubble x={540} y={293} w={845} h={262} text={"Who's using BraveVoice\ntoday?"} />
      {ROLES.map((r, i) => (
        <SelectCard
          spin
          key={r.value}
          x={165}
          y={ys[i]}
          w={1170}
          h={240}
          radius={60}
          label={`${r.title}. ${r.subtitle}`}
          selected={role === r.value}
          onPress={() => setRole(r.value)}
          check={{ dx: -60, dy: 45 }}>
          {chip(120, 120, r.chip, r.icon(64 * s))}
          <View style={box(230, 40, 900, 75)}>
            <DText size={54} font="title">
              {r.title}
            </DText>
          </View>
          <View style={box(230, 115, 900, 50)}>
            <DText size={31} color={BV.subtext}>
              {r.subtitle}
            </DText>
          </View>
        </SelectCard>
      ))}
      <RunawayButton
        label="Continue"
        isValid={!!role}
        onValidPress={next}
        hint="Tap who's using BraveVoice!"
        x={435}
        y={1655}
        w={628}
        h={155}
      />
      <TextLink label="Back" onPress={() => router.back()} cx={750} cy={1878} />
    </>
  );
}
