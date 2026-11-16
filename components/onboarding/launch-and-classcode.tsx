// Class-code step (adapted from the BraveVoice reference file to the theme, design canvas and
// Reanimated 4): OTP-style class code with checking / success / failure states.
// The launch screen that used to live here is now components/onboarding/launch-screen.tsx.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { ConfettiRain } from '@/components/onboarding/confetti-rain';
import { DText, KeyIcon, LockIcon, TextLink, useBox, useCanvas } from '@/components/onboarding/design-kit';
import { FinLoader } from '@/components/onboarding/onboarding-animations';
import { BV, CLASS_CODE_LENGTH } from '@/constants/onboarding-theme';
import { getAssignmentFor } from '@/src/data/practiceAssignments';
import { findStudentByCode, findTherapistByClassCode } from '@/lib/accounts/store';
import { finSpeak } from '@/lib/fin-voice';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/* ================================================================== */
/* CLASS CODE STEP                                                  */
/* ================================================================== */

type Status = 'typing' | 'checking' | 'success' | 'fail';

/** Renders inside an OnboardingCanvas; coordinates are mockup units. */
export function ClassCodeStep({ onVerified, onSkip }: { onVerified: (code: string) => void; onSkip: () => void }) {
  const { landscape, s } = useCanvas();
  const box = useBox();
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<Status>('typing');
  const inputRef = useRef<TextInput>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const shake = useSharedValue(0);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Returning here (Back from the next step) starts fresh instead of re-showing the success card.
  useFocusEffect(
    useCallback(() => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      setStatus('typing');
      setCode('');
    }, [])
  );
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const verify = (v: string) => {
    setStatus('checking');
    Keyboard.dismiss();
    later(() => {
      // Real validation: the code must match an actual student code, a therapist's class code, or a
      // demo practice assignment. A made-up code is rejected.
      if (findStudentByCode(v) || findTherapistByClassCode(v) || getAssignmentFor(v)) {
        setStatus('success');
        finSpeak('code_success');
        later(() => onVerified(v), 1500); // auto-advance
      } else {
        setStatus('fail');
        shake.value = withSequence(
          withTiming(-12, { duration: 55 }),
          withTiming(12, { duration: 55 }),
          withTiming(-8, { duration: 55 }),
          withTiming(8, { duration: 55 }),
          withTiming(0, { duration: 55 })
        );
        later(() => setCode(''), 600); // clear for retry
      }
    }, 700);
  };

  const onChange = (raw: string) => {
    if (status === 'checking' || status === 'success') return;
    const v = raw
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, CLASS_CODE_LENGTH);
    setCode(v);
    if (status === 'fail') setStatus('typing');
    // Check as soon as a real code is matched (student/class codes are shorter than 7) or the boxes
    // are full (a full but unknown code then fails).
    if (v.length === CLASS_CODE_LENGTH || findStudentByCode(v) || findTherapistByClassCode(v) || getAssignmentFor(v)) {
      verify(v);
    }
  };

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  if (status === 'success') return <ClassCodeSuccess />;

  const L = landscape
    ? {
        cx: 1000,
        width: 2000,
        key: 420,
        title: 530,
        sub: 615,
        row: 680,
        boxW: 170,
        boxH: 210,
        gap: 30,
        status: 960,
        skip: 1060,
      }
    : {
        cx: 750,
        width: 1500,
        key: 620,
        title: 740,
        sub: 830,
        row: 910,
        boxW: 160,
        boxH: 210,
        gap: 22,
        status: 1220,
        skip: 1330,
      };
  const rowW = L.boxW * CLASS_CODE_LENGTH + L.gap * (CLASS_CODE_LENGTH - 1);
  const activeIx = Math.min(code.length, CLASS_CODE_LENGTH - 1);

  return (
    <>
      <View style={[box(L.cx - 64, L.key - 64, 128, 128), styles.keyDisc, { borderRadius: 64 * s }]}>
        <KeyIcon size={70 * s} color={BV.keyInk} />
      </View>
      <View style={box(0, L.title - 60, L.width, 120)}>
        <DText size={88} font="title" align="center">
          Enter your class code
        </DText>
      </View>
      <View style={box(0, L.sub - 28, L.width, 56)}>
        <DText size={38} color={BV.subtext} align="center">
          From your therapist
        </DText>
      </View>

      {/* One hidden input drives every box — far more reliable than five inputs. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Class code, ${code.length} of ${CLASS_CODE_LENGTH} characters entered`}
        onPress={() => inputRef.current?.focus()}
        style={box(L.cx - rowW / 2, L.row, rowW, L.boxH)}>
        <Animated.View style={[StyleSheet.absoluteFill, rowStyle]}>
          {Array.from({ length: CLASS_CODE_LENGTH }, (_, i) => {
            const active = i === activeIx && status === 'typing';
            const failed = status === 'fail';
            return (
              <View
                key={i}
                style={[
                  box(i * (L.boxW + L.gap), 0, L.boxW, L.boxH),
                  styles.otpBox,
                  { borderRadius: 40 * s, borderWidth: 4 * s },
                  active && [styles.otpBoxActive, { borderWidth: 6 * s, shadowRadius: 14 * s }],
                  failed && styles.otpBoxFail,
                ]}>
                <DText size={84} font="title">
                  {code[i] ?? ''}
                </DText>
              </View>
            );
          })}
        </Animated.View>
        <TextInput
          ref={inputRef}
          value={code}
          onChangeText={onChange}
          autoFocus
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          textContentType="oneTimeCode"
          maxLength={CLASS_CODE_LENGTH}
          caretHidden
          style={styles.hiddenInput}
          accessibilityLabel="Class code"
        />
      </Pressable>

      {status === 'checking' ? (
        <View style={[box(L.cx - 400, L.status - 55, 800, 110), styles.inlineRow]}>
          <FinLoader size={150 * s} />
          <DText size={38} color={BV.subtext}>
            Checking your code…
          </DText>
        </View>
      ) : null}
      {status === 'fail' ? (
        <View style={box(L.cx - 450, L.status - 50, 900, 100)}>
          <DText size={36} color={BV.coral} align="center">
            Hmm, that code isn&apos;t right — ask your therapist to check it!
          </DText>
        </View>
      ) : null}

      <TextLink label="Skip for now" onPress={onSkip} cx={L.cx} cy={L.skip} color={BV.primary} />
    </>
  );
}

/* --- success: card + self-drawing checkmark + badge + confetti ------ */

const CHECK_PATH = 'M16 38 L30 52 L56 22';
const CHECK_LEN = 60; // length of the tick path: √(14²+14²) + √(26²+30²) ≈ 59.5

function ClassCodeSuccess() {
  const { s } = useCanvas();
  const draw = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    pop.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.back(1.6)) });
    draw.value = withDelay(200, withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) }));
  }, [pop, draw]);

  const checkProps = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LEN * (1 - draw.value) }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: pop.value,
    transform: [{ scale: interpolate(pop.value, [0, 1], [0.7, 1]) }],
  }));

  const ring = 150 * s;
  return (
    <>
      <ConfettiRain burst />
      <View style={[StyleSheet.absoluteFill, styles.centerAll]} pointerEvents="none">
        <Animated.View
          style={[
            styles.successCard,
            {
              borderRadius: 60 * s,
              paddingVertical: 60 * s,
              paddingHorizontal: 70 * s,
              gap: 18 * s,
              borderWidth: 4 * s,
            },
            cardStyle,
          ]}
          accessibilityLiveRegion="polite"
          accessibilityLabel="You're in! Your class code is verified">
          <View style={[styles.checkRing, { width: ring, height: ring, borderRadius: 40 * s, borderWidth: 6 * s }]}>
            <Svg width={ring * 0.65} height={ring * 0.65} viewBox="0 0 72 72">
              <AnimatedPath
                d={CHECK_PATH}
                stroke={BV.success}
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                strokeDasharray={`${CHECK_LEN}`}
                animatedProps={checkProps}
              />
            </Svg>
          </View>
          <DText size={88} font="title" align="center">
            You&apos;re in!
          </DText>
          <DText size={38} color={BV.subtext} align="center">
            Your class code is verified
          </DText>
          <View style={[styles.badge, { paddingHorizontal: 30 * s, paddingVertical: 16 * s, gap: 12 * s }]}>
            <LockIcon size={32 * s} color={BV.noteInk} />
            <DText size={30} font="semibold">
              Safe & secure — no real names, no recordings ever
            </DText>
          </View>
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centerAll: { alignItems: 'center', justifyContent: 'center' },

  keyDisc: { backgroundColor: BV.gold, alignItems: 'center', justifyContent: 'center' },
  otpBox: {
    backgroundColor: BV.white,
    borderColor: BV.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxActive: {
    borderColor: BV.primary,
    shadowColor: BV.primary,
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 0 },
  },
  otpBoxFail: { borderColor: BV.coral, backgroundColor: BV.failFill },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },

  successCard: {
    backgroundColor: BV.white,
    alignItems: 'center',
    borderColor: BV.border,
    shadowColor: BV.success,
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    maxWidth: 720,
  },
  checkRing: {
    borderColor: BV.success,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BV.successFill,
  },
  badge: { backgroundColor: BV.successSoft, borderRadius: 999, flexDirection: 'row', alignItems: 'center' },
});
