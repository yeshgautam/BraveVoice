// Mic check: the child holds the mic button, says "Hi Fin!" and sees their voice do something —
// colored rings pulse from the mic with their loudness. The mic listens only while the button is
// held (BraveMic hold-to-talk, ambient mode); any voice heard before they let go is a success. Only live loudness is used —
// nothing is recorded, kept or sent anywhere. The floor is stored as this device's calibration
// baseline. Skippable.

import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import {
  Bubble,
  Decor,
  DText,
  FinArt,
  GradientButton,
  MicIcon,
  OnboardingCanvas,
  TextLink,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { Enter, VoiceRipples } from '@/components/onboarding/scene-moments';
import { BV } from '@/constants/onboarding-theme';
import { useMicCalibration } from '@/contexts/mic-calibration-context';
import { useBraveMic } from '@/hooks/use-brave-mic';
import { getFloorDb } from '@/lib/brave-mic';
import { finSpeak } from '@/lib/fin-voice';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 150, y: 200, r: 290 },
    { t: 'circle', x: 1880, y: 1360, r: 360 },
    { t: 'star', x: 1830, y: 330, size: 60, color: BV.gold, rot: 10 },
    { t: 'dot', x: 1910, y: 760, d: 40, color: BV.success },
    { t: 'star', x: 140, y: 760, size: 55, color: BV.purple, rot: -10 },
  ],
  port: [
    { t: 'circle', x: 120, y: 200, r: 280 },
    { t: 'circle', x: 1400, y: 1840, r: 340 },
    { t: 'star', x: 1380, y: 480, size: 60, color: BV.gold, rot: 10 },
    { t: 'dot', x: 95, y: 1050, d: 40, color: BV.coral },
  ],
};

export default function MicCheckScreen() {
  return (
    <OnboardingCanvas step="mic-check" decor={DECOR}>
      <MicCheckBody />
    </OnboardingCanvas>
  );
}

type Heard = 'not-yet' | 'yes' | 'quiet';

function MicCheckBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { setBaseline } = useMicCalibration();
  const [heard, setHeard] = useState<Heard>('not-yet');
  const [holding, setHolding] = useState(false);
  const heldRef = useRef(false);
  const voicedRef = useRef(0);
  const mic = useBraveMic({
    mode: 'ambient',
    holdToTalk: true,
    onVoicedMs: (total) => {
      voicedRef.current = total;
    },
    onVoiceEnd: (total) => {
      voicedRef.current = Math.max(voicedRef.current, total, 1);
    },
  });
  const listening = mic.listening || holding;
  const level = mic.volume;
  const { jaw } = useFinLine('mic_check');

  // Hold-to-talk: the mic listens only while the button is held down.
  const pressIn = async () => {
    if (heldRef.current) return;
    heldRef.current = true;
    voicedRef.current = 0;
    setHolding(true);
    setHeard('not-yet');
    const ok = await mic.start();
    // The finger already lifted (e.g. while the permission prompt was up).
    if (ok && !heldRef.current) mic.stop();
  };
  const pressOut = () => {
    if (!heldRef.current) return;
    heldRef.current = false;
    setHolding(false);
    mic.release();
    if (voicedRef.current > 0) {
      setBaseline(getFloorDb());
      setHeard('yes');
      // Listening has stopped, so Fin can talk.
      finSpeak('mic_success');
    } else if (!mic.permissionDenied) {
      setHeard('quiet');
    }
  };

  const status = mic.permissionDenied
    ? 'Mic is off — a grown-up can turn it on in Settings.'
    : listening
      ? 'Listening… say "Hi Fin!" then let go'
      : heard === 'yes'
        ? 'Fin heard you!'
        : heard === 'quiet'
          ? "Didn't quite catch that — hold the mic and try again!"
          : 'Hold the mic and say "Hi Fin!"';

  const next = () => router.push('/onboarding/class-code');

  const L = landscape
    ? {
        bubble: { x: 548, y: 190, w: 904, h: 165 },
        fin: { cx: 700, top: 420, w: 330 },
        mic: { cx: 1300, cy: 615, r: 120 },
        status: 905,
        note: 970,
        cx: 1000,
        width: 2000,
        button: { x: 685, y: 1045, w: 630, h: 140 },
        skip: 1240,
        back: 1320,
      }
    : {
        bubble: { x: 297, y: 230, w: 906, h: 170 },
        fin: { cx: 750, top: 470, w: 320 },
        mic: { cx: 750, cy: 1130, r: 120 },
        status: 1370,
        note: 1440,
        cx: 750,
        width: 1500,
        button: { x: 435, y: 1540, w: 628, h: 150 },
        skip: 1760,
        back: 1872,
      };
  const ripple = L.mic.r * 4.2;

  return (
    <>
      <Enter i={0}>
        <Bubble {...L.bubble} text="Say hi to Fin!" />
      </Enter>
      <Enter i={1}>
        <FinArt
          pose={listening ? 'idle' : heard === 'yes' ? 'clap' : 'wave'}
          cx={L.fin.cx}
          bottom={L.fin.top + L.fin.w * 1.16}
          width={L.fin.w * 1.03}
          jaw={jaw}
        />
      </Enter>
      <Enter i={2}>
        <View style={[box(L.mic.cx - ripple / 2, L.mic.cy - ripple / 2, ripple, ripple), styles.center]}>
          <VoiceRipples size={ripple * s} level={level} active={listening} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hold to talk to Fin"
            accessibilityHint="Hold the button while you say Hi Fin, then let go"
            onPressIn={pressIn}
            onPressOut={pressOut}
            style={({ pressed }) => [
              styles.mic,
              {
                width: L.mic.r * 2 * s,
                height: L.mic.r * 2 * s,
                borderRadius: L.mic.r * s,
                backgroundColor: heard === 'yes' && !listening ? BV.success : BV.primary,
              },
              pressed && styles.pressed,
            ]}>
            <MicIcon size={100 * s} color={BV.white} strokeWidth={2.2} />
          </Pressable>
        </View>
      </Enter>
      <Enter i={3}>
        <View style={box(0, L.status - 30, L.width, 60)}>
          <DText size={44} font="title" align="center" color={mic.permissionDenied ? BV.coral : BV.text}>
            {status}
          </DText>
        </View>
        <View style={box(0, L.note - 25, L.width, 50)}>
          <DText size={31} color={BV.subtext} align="center">
            Fin listens while you play — he never saves your voice.
          </DText>
        </View>
      </Enter>
      <Enter i={4}>
        {mic.permissionDenied ? (
          <GradientButton
            label="Open Settings"
            dissolve={false}
            onPress={() => Linking.openSettings()}
            box={box(L.button.x, L.button.y, L.button.w, L.button.h)}
          />
        ) : (
          <GradientButton
            label="Continue"
            onPress={next}
            disabled={heard !== 'yes'}
            box={box(L.button.x, L.button.y, L.button.w, L.button.h)}
          />
        )}
        <TextLink label="Skip for now" onPress={next} cx={L.cx} cy={L.skip} color={BV.primary} />
        <TextLink label="Back" onPress={() => router.back()} cx={L.cx} cy={L.back} />
      </Enter>
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  mic: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: BV.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 6,
  },
  pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
});
