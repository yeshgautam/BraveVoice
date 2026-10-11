// Parent education page (reached from Parent Settings, never child-facing): the three types of
// disfluency, what not to say, what helps, and a reassurance that stuttering during practice is
// part of the process.

import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BRAND, CORAL, GREEN, Label } from '@/components/app/grownup';
import { Card, Icon, IconTile, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { CandyKey, useAppTheme } from '@/constants/app-theme';

const DISFLUENCY_TYPES: { key: string; label: string; example: string; body: string; color: CandyKey }[] = [
  {
    key: 'repetitions',
    label: 'Repetitions',
    example: '"p-p-p-pencil" or "my my my pencil"',
    body: 'Repeating a sound, syllable, or whole word one or more times before moving on.',
    color: 'purple',
  },
  {
    key: 'prolongations',
    label: 'Prolongations',
    example: '"mmmmmustard"',
    body: 'Stretching a single sound out longer than usual before the rest of the word comes out.',
    color: 'orange',
  },
  {
    key: 'blocks',
    label: 'Blocks',
    example: 'A silent pause mid-word, like the word is "stuck"',
    body: "Speech and airflow briefly stop entirely — your child may look like they're straining to get the word out.",
    color: 'teal',
  },
];

const DO_NOT_SAY = [
  {
    phrase: '"Slow down"',
    why: "It puts attention on HOW they're talking instead of WHAT they're saying, which usually adds more pressure, not less.",
  },
  {
    phrase: 'Finishing their sentences',
    why: 'It signals impatience and takes away their chance to work through the moment themselves.',
  },
];

const WHAT_HELPS = [
  'Patient, unhurried listening — give them all the time they need.',
  "Not rushing or jumping in, even when it's tempting.",
  'Modeling relaxed, easy speech yourself in everyday conversation.',
];

export default function UnderstandingStutteringScreen() {
  const t = useAppTheme();
  return (
    <Screen
      title="Understanding Stuttering"
      subtitle="A quick guide to what you might notice at home, and how to support your child through it."
      back>
      <Label text="Three types of disfluency" />
      <View style={styles.types}>
        {DISFLUENCY_TYPES.map((d, i) => (
          <Animated.View
            key={d.key}
            entering={FadeInDown.delay(i * 70)
              .springify()
              .damping(14)}
            style={{ flex: 1 }}>
            <Card padded style={{ gap: 8, flex: 1 }} tint={d.color}>
              <IconTile icon={i === 0 ? 'sparkle' : i === 1 ? 'music' : 'lock'} color={d.color} size={48} />
              <T size={22} weight="title">
                {d.label}
              </T>
              <T size={15} weight="bold" style={{ fontStyle: 'italic' }}>
                {d.example}
              </T>
              <T size={15} color={t.subtext} style={{ lineHeight: 22 }}>
                {d.body}
              </T>
            </Card>
          </Animated.View>
        ))}
      </View>

      <View style={styles.cols}>
        <View style={{ flex: 1 }}>
          <Label text="What not to say" />
          <Card>
            {DO_NOT_SAY.map((d, i) => (
              <View
                key={d.phrase}
                style={[
                  styles.item,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline },
                ]}>
                <View style={[styles.mark, { backgroundColor: `${CORAL}22` }]}>
                  <Icon name="close" size={18} color={CORAL} strokeWidth={3} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T size={17} weight="bold">
                    {d.phrase}
                  </T>
                  <T size={15} color={t.subtext} style={{ lineHeight: 22 }}>
                    {d.why}
                  </T>
                </View>
              </View>
            ))}
          </Card>
        </View>
        <View style={{ flex: 1 }}>
          <Label text="What helps" />
          <Card>
            {WHAT_HELPS.map((h, i) => (
              <View
                key={h}
                style={[
                  styles.item,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline },
                ]}>
                <View style={[styles.mark, { backgroundColor: `${GREEN}22` }]}>
                  <Icon name="heart" size={17} color={GREEN} strokeWidth={2.6} fill />
                </View>
                <T size={16} style={{ flex: 1, lineHeight: 23 }}>
                  {h}
                </T>
              </View>
            ))}
          </Card>
        </View>
      </View>

      <Card style={styles.reassure} tint="blue">
        <WavingFin size={150} routine={['encourage', 'proud', 'wave']} />
        <T size={18} weight="bold" style={{ flex: 1, lineHeight: 27 }} color={BRAND}>
          It&apos;s completely normal for your child to still stutter sometimes during practice — that&apos;s not a
          failure, it&apos;s part of the process. Progress isn&apos;t about eliminating every bump; it&apos;s about
          building confidence and real tools they can reach for.
        </T>
      </Card>

      <T size={14} color={t.subtext} style={{ textAlign: 'center', marginTop: 20, lineHeight: 21 }}>
        If you have concerns about your child&apos;s speech, please stay in touch with their speech-language pathologist
        — they know your child&apos;s specific plan best.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  types: { flexDirection: 'row', gap: 16 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  item: { flexDirection: 'row', gap: 14, padding: 18, alignItems: 'flex-start' },
  mark: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  reassure: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, marginTop: 26 },
});
