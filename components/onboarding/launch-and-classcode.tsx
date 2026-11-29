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
import { BV, CLASS_CODE_LENGTH, STUDENT_CODE_LENGTH } from '@/constants/onboarding-theme';
import { getAssignmentFor } from '@/src/data/practiceAssignments';
import { findClassCloud, studentByCodeCloud } from '@/lib/accounts/cloud';
import { finSpeak } from '@/lib/fin-voice';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/* ================================================================== */
/* GENERIC OTP CODE STEP (class code = 7 boxes, student code = 9)    */
/* ================================================================== */

type Status = 'typing' | 'checking' | 'success' | 'fail';

type CodeStepProps = {
  length: number;
  title: string;
  subtitle: string;
  successTitle?: string;
  successSubtitle?: string;
  /** Resolve true if the typed code is valid. */
  validate: (code: string) => Promise<boolean>;
  onVerified: (code: string) => void;
  onSkip?: () => void;
  failText?: string;
};

/** Renders inside an OnboardingCanvas; coordinates are mockup units. */
function CodeStep({
  length,
  title,
  subtitle,
  successTitle,
  successSubtitle,
  validate,
  onVerified,
  onSkip,
  failText,
}: CodeStepProps) {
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

  const verify = async (v: string) => {
    setStatus('checking');
    Keyboard.dismiss();
    const ok = await validate(v);
    if (ok) {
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
  };

  const onChange = (raw: string) => {
    if (status === 'checking' || status === 'success') return;
    const v = raw
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, length);
    setCode(v);
    if (status === 'fail') setStatus('typing');
    if (v.length === length) {
      void verify(v);
    }
  };

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  if (status === 'success') {
    return <CodeSuccess title={successTitle ?? "You're in!"} subtitle={successSubtitle ?? 'Your code is verified'} />;
  }

  const base = landscape
    ? { cx: 1000, width: 2000, key: 420, title: 530, sub: 615, row: 680, boxW: 170, boxH: 210, gap: 30, status: 960, skip: 1060, maxRow: 1760 }
    : { cx: 750, width: 1500, key: 620, title: 740, sub: 830, row: 910, boxW: 160, boxH: 210, gap: 22, status: 1220, skip: 1330, maxRow: 1360 };
  // Shrink box width when there are more boxes (9-char student code) so the row still fits.
  const boxW = Math.min(base.boxW, (base.maxRow - base.gap * (length - 1)) / length);
  const L = { ...base, boxW };
  const rowW = L.boxW * length + L.gap * (length - 1);
  const activeIx = Math.min(code.length, length - 1);

  return (
    <>
      <View style={[box(L.cx - 64, L.key - 64, 128, 128), styles.keyDisc, { borderRadius: 64 * s }]}>
        <KeyIcon size={70 * s} color={BV.keyInk} />
      </View>
      <View style={box(0, L.title - 60, L.width, 120)}>
        <DText size={88} font="title" align="center">
          {title}
        </DText>
      </View>
      <View style={box(0, L.sub - 28, L.width, 56)}>
        <DText size={38} color={BV.subtext} align="center">
          {subtitle}
        </DText>
      </View>

      {/* One hidden input drives every box — far more reliable than many inputs. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Code, ${code.length} of ${length} characters entered`}
        onPress={() => inputRef.current?.focus()}
        style={box(L.cx - rowW / 2, L.row, rowW, L.boxH)}>
        <Animated.View style={[StyleSheet.absoluteFill, rowStyle]}>
          {Array.from({ length }, (_, i) => {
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
          maxLength={length}
          caretHidden
          style={styles.hiddenInput}
          accessibilityLabel={title}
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
            {failText ?? "Hmm, that code isn't right — ask your therapist to check it!"}
          </DText>
        </View>
      ) : null}

      {onSkip ? <TextLink label="Skip for now" onPress={onSkip} cx={L.cx} cy={L.skip} color={BV.primary} /> : null}
    </>
  );
}

/** Step 1: the class code (identifies the therapist's class). */
export function ClassCodeStep({ onVerified, onSkip }: { onVerified: (code: string) => void; onSkip: () => void }) {
  return (
    <CodeStep
      length={CLASS_CODE_LENGTH}
      title="Enter your class code"
      subtitle="From your therapist"
      successSubtitle="Your class code is verified"
      validate={async (v) => !!(await findClassCloud(v)) || !!getAssignmentFor(v)}
      onVerified={onVerified}
      onSkip={onSkip}
    />
  );
}

/** Step 2: the student's own 9-char sign-in code. Optionally scoped to the class just entered. */
export function StudentCodeStep({
  classCode,
  onVerified,
  onSkip,
}: {
  classCode?: string;
  onVerified: (code: string) => void;
  onSkip?: () => void;
}) {
  return (
    <CodeStep
      length={STUDENT_CODE_LENGTH}
      title="Enter your student code"
      subtitle="Your own special code"
      successTitle="Welcome!"
      successSubtitle="You're all signed in"
      failText="Hmm, that student code isn't right — check it with your therapist!"
      validate={async (v) => {
        const stu = await studentByCodeCloud(v);
        if (!stu) return false;
        // If a class code was entered, the student must belong to that class.
        if (classCode && stu.classCode && stu.classCode.toUpperCase() !== classCode.toUpperCase()) return false;
        return true;
      }}
      onVerified={onVerified}
      onSkip={onSkip}
    />
  );
}

/* --- success: card + self-drawing checkmark + badge + confetti ------ */

const CHECK_PATH = 'M16 38 L30 52 L56 22';
const CHECK_LEN = 60; // length of the tick path: √(14²+14²) + √(26²+30²) ≈ 59.5

function CodeSuccess({ title, subtitle }: { title: string; subtitle: string }) {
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
            {title}
          </DText>
          <DText size={38} color={BV.subtext} align="center">
            {subtitle}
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
