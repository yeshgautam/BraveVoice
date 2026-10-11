import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import {
  Bubble,
  Decor,
  Disc,
  FinArt,
  DText,
  OnboardingCanvas,
  TextLink,
  useBox,
  useCanvas,
} from '@/components/onboarding/design-kit';
import { useFinLine } from '@/components/onboarding/fin-voice';
import { RunawayButton } from '@/components/onboarding/onboarding-animations';
import { BalloonAgePicker, Enter } from '@/components/onboarding/scene-moments';
import { BV, BVType, LITTLE_VOICES_MAX_AGE } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';
import { USERNAME_MAX_LENGTH } from '@/lib/onboarding/auth-validation';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 1890, y: 110, r: 330 },
    { t: 'circle', x: 230, y: 1380, r: 350 },
    { t: 'star', x: 905, y: 288, size: 55, color: BV.gold, rot: 12 },
    { t: 'dot', x: 88, y: 703, d: 42, color: BV.coral },
    { t: 'star', x: 1910, y: 935, size: 55, color: BV.success, rot: 10 },
    { t: 'dot', x: 1815, y: 1405, d: 36, color: BV.purple },
  ],
  port: [
    { t: 'circle', x: 1400, y: 130, r: 300 },
    { t: 'circle', x: 120, y: 1720, r: 330 },
    { t: 'star', x: 188, y: 628, size: 55, color: BV.gold, rot: 12, opacity: 0.55 },
    { t: 'dot', x: 102, y: 1025, d: 42, color: BV.coral },
    { t: 'star', x: 1378, y: 1375, size: 60, color: BV.success, rot: 10 },
  ],
};

// Step 3 — hero nickname (never a real name; stored as `username`) + age 4–12. Age picks the
// suggested mode on the next step.
export default function NameAgeScreen() {
  return (
    <OnboardingCanvas step="name-age" decor={DECOR}>
      <NameAgeBody />
    </OnboardingCanvas>
  );
}

function NameAgeBody() {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine('hero_name');
  const { username, setUsername, age, setAge, setMode } = useOnboarding();
  const [focused, setFocused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const ready = username.trim().length > 0 && age !== null;

  const next = () => {
    if (age !== null) setMode(age <= LITTLE_VOICES_MAX_AGE ? 'young' : 'older');
    router.push('/onboarding/speech-focus');
  };

  // Card-local layout (card origin = top-left of the white form card).
  const L = landscape
    ? {
        card: { x: 880, y: 293, w: 1008, h: 789 },
        pad: 75,
        inner: 857,
        label1: 99,
        input1: 152,
        label2: 342,
        input2: 395,
        note: 563,
        noteH: 121,
      }
    : {
        card: { x: 165, y: 937, w: 1170, h: 718 },
        pad: 70,
        inner: 1030,
        label1: 93,
        input1: 143,
        label2: 326,
        input2: 376,
        note: 538,
        noteH: 108,
      };
  const { card } = L;
  const fieldStyle = (active: boolean) => [
    styles.field,
    {
      borderRadius: 55 * s,
      borderWidth: (active ? 5 : 4) * s,
      borderColor: active ? BV.primary : BV.border,
      paddingHorizontal: 22 * s,
    },
  ];

  return (
    <>
      {landscape ? (
        <>
          <Enter i={0}>
            <Bubble x={178} y={250} w={612} h={185} text="What's your hero name?" size={56} tail={0.28} />
          </Enter>
          <Enter i={1}>
            <Disc cx={440} cy={935} r={315} />
            <FinArt pose="idle" cx={440} bottom={1130} width={354} jaw={jaw} />
          </Enter>
        </>
      ) : (
        <>
          <Enter i={0}>
            <Bubble x={733} y={263} w={612} h={187} text="What's your hero name?" size={56} tail={0.28} />
          </Enter>
          <Enter i={1}>
            <Disc cx={425} cy={555} r={285} />
            <FinArt pose="idle" cx={425} bottom={720} width={310} jaw={jaw} />
          </Enter>
        </>
      )}

      <Enter i={2}>
        <View style={[box(card.x, card.y, card.w, card.h), styles.card, { borderRadius: 75 * s, borderWidth: 4 * s }]}>
          <View style={box(L.pad, L.label1 - 25, L.inner, 55)}>
            <DText size={40} font="title" color={BV.primary}>
              Hero nickname
            </DText>
          </View>
          <TextInput
            style={[box(L.pad, L.input1, L.inner, 140), ...fieldStyle(focused), { fontSize: 48 * s }]}
            value={username}
            onChangeText={setUsername}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="e.g. Splashy"
            placeholderTextColor={BV.placeholder}
            autoCapitalize="words"
            autoCorrect={false}
            autoComplete="off"
            textContentType="none"
            maxLength={USERNAME_MAX_LENGTH}
            returnKeyType="done"
            accessibilityLabel="Hero nickname"
          />
          <View style={box(L.pad, L.label2 - 25, L.inner, 55)}>
            <DText size={40} font="title" color={BV.primary}>
              How old are you?
            </DText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={age ? `Age ${age}. Tap to change` : 'How old are you? Tap to choose'}
            onPress={() => setPickerOpen(true)}
            style={[box(L.pad, L.input2, L.inner, 140), ...fieldStyle(pickerOpen), styles.fieldRow]}>
            <DText size={48} color={age ? BV.text : BV.placeholder}>
              {age ? `${age} years old` : 'Tap to choose'}
            </DText>
          </Pressable>
          <View style={[box(L.pad, L.note, L.inner, L.noteH), styles.note, { borderRadius: 45 * s }]}>
            <DText size={31} color={BV.noteInk} align="center">
              Nicknames only. We never ask for your real name.
            </DText>
          </View>
        </View>
      </Enter>

      <Enter i={3}>
        {landscape ? (
          <>
            <RunawayButton
              label="Continue"
              isValid={ready}
              onValidPress={next}
              hint="Add a hero nickname and your age!"
              x={1043}
              y={1253}
              w={682}
              h={145}
            />
            <TextLink label="Back" onPress={() => router.back()} cx={1384} cy={1445} />
          </>
        ) : (
          <>
            <RunawayButton
              label="Continue"
              isValid={ready}
              onValidPress={next}
              hint="Add a hero nickname and your age!"
              x={435}
              y={1728}
              w={628}
              h={157}
            />
            <TextLink label="Back" onPress={() => router.back()} cx={750} cy={1937} />
          </>
        )}
      </Enter>

      <BalloonAgePicker
        visible={pickerOpen}
        selected={age}
        onClose={() => setPickerOpen(false)}
        onPick={(value) => {
          setAge(value);
          setPickerOpen(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: BV.white,
    borderColor: BV.border,
  },
  field: {
    backgroundColor: BV.field,
    fontFamily: BVType.body,
    color: BV.text,
  },
  fieldRow: {
    justifyContent: 'center',
  },
  note: {
    backgroundColor: BV.noteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
