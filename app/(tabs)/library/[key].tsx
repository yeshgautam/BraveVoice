// One strategy from the Library: how to do it (Fin acts it out), then the child picks a letter
// A–Z to practice and where it sits in the word (beginning / middle / end / all), sees practice
// words, and hearts that combo to add it to Favorites.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Card, Chip, Icon, Screen, Section, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { hasWords, STRATEGY_BY_KEY, StrategyKey, WORD_POSITIONS, WordPosition, wordsFor } from '@/constants/strategies';
import { LETTERS } from '@/constants/word-bank';
import { useFavorites } from '@/contexts/favorites-context';

export default function StrategyScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ key: string; letter?: string; position?: WordPosition }>();
  const s = STRATEGY_BY_KEY[params.key as StrategyKey];
  const { isFavorite, toggle } = useFavorites();
  // Opening a favorite deep-links its letter + position.
  const [letter, setLetter] = useState<string | null>(params.letter ?? null);
  const [position, setPosition] = useState<WordPosition>(params.position ?? 'all');
  const pop = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  if (!s) {
    return (
      <Screen title="Not found" back>
        <T size={18}>That strategy isn&apos;t in the Library.</T>
      </Screen>
    );
  }

  const color = CANDY[s.color];
  const combo = letter ? { key: s.key, letter, position } : null;
  const fav = combo ? isFavorite(combo) : false;
  const words = letter ? wordsFor(letter, position) : [];

  const pickLetter = (l: string) => {
    setLetter(l);
    // Some letters have no words at a position (nothing common ends in J) — fall back to All.
    if (!hasWords(l, position)) setPosition('all');
  };
  const toggleFav = () => {
    if (!combo) return;
    pop.value = withSequence(withTiming(1.35, { duration: 120 }), withSpring(1, { damping: 5 }));
    toggle(combo);
  };

  return (
    <Screen title={s.name} subtitle={s.tagline} back>
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card style={styles.hero} tint={s.color}>
          <Character kind="fin" size={200} action={s.action} />
          <View style={{ flex: 1, gap: 12 }}>
            <T size={15} weight="heavy" color={color[1]}>
              HOW TO DO IT
            </T>
            {s.steps.map((step, i) => (
              <View key={step} style={styles.step}>
                <View style={[styles.stepNum, { backgroundColor: color[1] }]}>
                  <T size={18} weight="fun" color="#FFFFFF">
                    {i + 1}
                  </T>
                </View>
                <T size={19} weight="bold" style={{ flex: 1 }}>
                  {step}
                </T>
              </View>
            ))}
          </View>
        </Card>
      </Animated.View>

      <Section label="1 · Pick a letter" color={s.color} right={letter ?? undefined}>
        <Card padded>
          <View style={styles.letters}>
            {LETTERS.map((l) => {
              const on = l === letter;
              return (
                <Bouncy
                  key={l}
                  waitForFlip={false}
                  onPress={() => pickLetter(l)}
                  accessibilityRole="radio"
                  accessibilityLabel={`Letter ${l}`}
                  accessibilityState={{ selected: on }}>
                  <View
                    style={[
                      styles.letter,
                      { backgroundColor: on ? color[1] : t.raised, borderColor: on ? color[1] : t.hairline },
                    ]}>
                    <T size={26} weight="fun" color={on ? '#FFFFFF' : t.text}>
                      {l}
                    </T>
                  </View>
                </Bouncy>
              );
            })}
          </View>
        </Card>
      </Section>

      <Section label="2 · Where in the word?" color={s.color}>
        <Card padded style={{ gap: 18 }}>
          <View style={styles.positions}>
            {WORD_POSITIONS.map((p) => {
              const on = p.key === position;
              const off = !!letter && !hasWords(letter, p.key);
              return (
                <Bouncy
                  key={p.key}
                  waitForFlip={false}
                  disabled={off}
                  onPress={() => setPosition(p.key)}
                  accessibilityRole="radio"
                  accessibilityLabel={p.label}
                  accessibilityState={{ selected: on, disabled: off }}
                  style={{ flex: 1, opacity: off ? 0.35 : 1 }}>
                  <View
                    style={[
                      styles.position,
                      { borderColor: on ? color[1] : t.hairline, backgroundColor: on ? color[1] : t.raised },
                    ]}>
                    <PositionDots position={p.key} active={on} color={on ? '#FFFFFF' : color[1]} muted={t.track} />
                    <T size={19} weight="title" color={on ? '#FFFFFF' : t.text}>
                      {p.label}
                    </T>
                  </View>
                </Bouncy>
              );
            })}
          </View>
          {letter ? (
            <>
              <T size={16} color={t.subtext}>
                Words with{' '}
                <T size={16} weight="heavy" color={color[1]}>
                  {letter}
                </T>{' '}
                {position === 'all' ? 'anywhere in the word' : `at the ${position} of the word`} — try these:
              </T>
              <View style={styles.examples}>
                {words.map((w) => (
                  <Chip key={w} label={w} />
                ))}
              </View>
            </>
          ) : (
            <T size={16} color={t.subtext}>
              Pick a letter above to see words to practice.
            </T>
          )}
        </Card>
      </Section>

      <View style={styles.actions}>
        <Bouncy
          waitForFlip={false}
          disabled={!combo}
          onPress={toggleFav}
          accessibilityLabel={fav ? 'Remove from favorites' : 'Add to favorites'}
          style={{ flex: 1, opacity: combo ? 1 : 0.45 }}>
          <View style={[styles.bigBtn, { backgroundColor: fav ? '#EC4899' : t.raised, borderColor: '#EC4899' }]}>
            <Animated.View style={heartStyle}>
              <Icon name="heart" fill={fav} size={30} color={fav ? '#FFFFFF' : '#EC4899'} strokeWidth={2.6} />
            </Animated.View>
            <T size={20} weight="title" color={fav ? '#FFFFFF' : '#EC4899'}>
              {!combo ? 'Pick a letter first' : fav ? 'In my favorites' : 'Add to favorites'}
            </T>
          </View>
        </Bouncy>
        <Bouncy onPress={() => router.push('/practice')} accessibilityLabel="Practice it" style={{ flex: 1 }}>
          <View style={[styles.bigBtn, { backgroundColor: '#1A6FA8', borderColor: '#1A6FA8' }]}>
            <Icon name="mic" size={28} color="#FFFFFF" strokeWidth={2.6} />
            <T size={20} weight="title" color="#FFFFFF">
              Practice it
            </T>
          </View>
        </Bouncy>
      </View>
    </Screen>
  );
}

/** Three dashes for a word's start / middle / end; the chosen part lights up. */
function PositionDots({
  position,
  active,
  color,
  muted,
}: {
  position: WordPosition;
  active: boolean;
  color: string;
  muted: string;
}) {
  const lit = (i: number) => position === 'all' || ['beginning', 'middle', 'end'][i] === position;
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={[styles.dot, { backgroundColor: lit(i) ? color : active ? 'rgba(255,255,255,0.35)' : muted }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 24, padding: 22, marginBottom: 28 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepNum: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  letters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  letter: { width: 62, height: 62, borderRadius: 18, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  positions: { flexDirection: 'row', gap: 12 },
  position: {
    minHeight: 96,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 18, height: 10, borderRadius: 5 },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actions: { flexDirection: 'row', gap: 16, marginTop: 8 },
  bigBtn: {
    minHeight: 76,
    borderRadius: 38,
    borderWidth: 2.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
