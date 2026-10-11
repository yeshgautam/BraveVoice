// "Meet the gang": every character action, playable on Fin, Shelly and Bruno.

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bouncy, Glass } from '@/components/app/glass';
import { Screen, Section, T } from '@/components/app/ui';
import { CharacterKind } from '@/components/characters/art';
import { ALL_ACTIONS, Character, CharacterAction } from '@/components/characters/character';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';

const KINDS: { kind: CharacterKind; name: string; color: CandyKey }[] = [
  { kind: 'fin', name: 'Fin', color: 'blue' },
  { kind: 'turtle', name: 'Shelly', color: 'green' },
  { kind: 'bear', name: 'Bruno', color: 'orange' },
];

export default function CharactersScreen() {
  const t = useAppTheme();
  const params = useLocalSearchParams<{ action?: string }>();
  const [action, setAction] = useState<CharacterAction>(
    ALL_ACTIONS.includes(params.action as CharacterAction) ? (params.action as CharacterAction) : 'wave'
  );
  useEffect(() => {
    if (ALL_ACTIONS.includes(params.action as CharacterAction)) setAction(params.action as CharacterAction);
  }, [params.action]);
  return (
    <Screen title="Meet the gang" subtitle="Tap a move and watch everyone do it!" back>
      <Glass style={styles.stage}>
        {KINDS.map((k) => (
          <View key={k.kind} style={styles.slot}>
            <Character kind={k.kind} size={250} action={action} />
            <T size={22} weight="title" color={CANDY[k.color][1]}>
              {k.name}
            </T>
          </View>
        ))}
      </Glass>
      <Section label="Moves" color="purple" right={action}>
        <View style={styles.moves}>
          {ALL_ACTIONS.map((a) => {
            const on = a === action;
            return (
              <Bouncy
                key={a}
                waitForFlip={false}
                onPress={() => setAction(a)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={a}>
                <Glass radius={999} style={[styles.move, on && { backgroundColor: t.accent }]}>
                  <T size={15} weight="heavy" color={on ? '#FFFFFF' : t.text}>
                    {a}
                  </T>
                </Glass>
              </Bouncy>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    marginBottom: 28,
    overflow: 'visible',
  },
  slot: { alignItems: 'center', gap: 6 },
  moves: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  move: { paddingHorizontal: 18, paddingVertical: 10, overflow: 'hidden' },
});
