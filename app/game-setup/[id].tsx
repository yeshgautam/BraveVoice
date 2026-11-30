// The 3-box setup shown before a game starts: how it's graded, which strategy, and how many
// players. "Start" launches the game with these choices. Grade is locked when a therapist assigned
// the game.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon, IconName, Screen, T } from '@/components/app/ui';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { GAME_BY_ID } from '@/constants/games';
import { isTwoPlayerCapable, useGameSettings } from '@/contexts/game-settings-context';
import { STRATEGIES, useStrategy } from '@/contexts/strategy-context';

export default function GameSetupScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { id, assigned, grade } = useLocalSearchParams<{ id: string; assigned?: string; grade?: string }>();
  const game = GAME_BY_ID[id ?? ''];
  const { gradeMode, setGradeMode, gradeLocked, setGradeLocked, players, setPlayers } = useGameSettings();
  const { activeStrategy, setActiveStrategy, anyStrategy, setAnyStrategy } = useStrategy();
  const twoP = isTwoPlayerCapable(id ?? '');

  // Therapist-assigned games lock the grade mode to exactly what the therapist chose — unless they
  // chose "Choice", which leaves it up to the child.
  useEffect(() => {
    if (assigned === '1') {
      if (grade === 'choice') {
        setGradeLocked(false);
      } else if (grade === 'self') {
        setGradeMode('self');
        setGradeLocked(true);
      } else {
        setGradeMode('auto'); // 'fin'/default
        setGradeLocked(true);
      }
    } else {
      setGradeLocked(false);
    }
  }, [assigned, grade, setGradeLocked, setGradeMode]);

  if (!game) {
    return (
      <Screen title="Not found" back>
        <T size={18}>That game isn&apos;t on the list.</T>
      </Screen>
    );
  }

  const start = () => router.replace(`/play/${id}`);

  return (
    <Screen title={`Set up ${game.name}`} subtitle="Pick how you want to play, then press Start!" back>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40, gap: 6 }}>
        {/* 1 — Grading */}
        <Box label="How do you check?" color="pink">
          <View style={styles.row}>
            <Choice
              icon="check"
              title="I grade myself"
              subtitle="Tap ✓ or ✗ after each word"
              selected={gradeMode === 'self'}
              disabled={gradeLocked}
              onPress={() => setGradeMode('self')}
              color="green"
            />
            <Choice
              icon="mic"
              title="Fin checks"
              subtitle="The mic listens for the word + strategy"
              selected={gradeMode === 'auto'}
              disabled={gradeLocked}
              onPress={() => setGradeMode('auto')}
              color="blue"
            />
          </View>
          {gradeLocked ? (
            <T size={13} color={t.subtext} style={{ marginTop: 6 }}>
              🔒 Your therapist set this to “{gradeMode === 'self' ? 'I grade myself' : 'Fin checks'}”.
            </T>
          ) : null}
        </Box>

        {/* 2 — Strategy */}
        <Box label="Which strategy?" color="teal">
          <View style={styles.wrap}>
            <Pill
              label="✨ Any"
              selected={anyStrategy}
              onPress={() => setAnyStrategy(true)}
            />
            {STRATEGIES.map((s) => (
              <Pill
                key={s.key}
                label={`${s.icon} ${s.label}`}
                selected={!anyStrategy && activeStrategy === s.key}
                onPress={() => {
                  setAnyStrategy(false);
                  setActiveStrategy(s.key);
                }}
              />
            ))}
          </View>
        </Box>

        {/* 3 — Players (only when the game supports 2) */}
        {twoP ? (
          <Box label="How many players?" color="orange">
            <View style={styles.row}>
              <Choice
                icon="person"
                title="1 Player"
                subtitle="Just you and Fin"
                selected={players === 1}
                onPress={() => setPlayers(1)}
                color="purple"
              />
              <Choice
                icon="users"
                title="2 Players"
                subtitle="Take turns, pass the iPad"
                selected={players === 2}
                onPress={() => setPlayers(2)}
                color="pink"
              />
            </View>
          </Box>
        ) : null}

        <Pressable onPress={start} style={({ pressed }) => [styles.start, pressed && { opacity: 0.85 }]}>
          <Icon name="games" size={30} color="#FFFFFF" strokeWidth={2.6} />
          <T size={28} weight="title" color="#FFFFFF">
            Start
          </T>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

function Box({ label, color, children }: { label: string; color: keyof typeof CANDY; children: React.ReactNode }) {
  const t = useAppTheme();
  return (
    <View style={{ marginTop: 18 }}>
      <View style={styles.boxHead}>
        <View style={[styles.dot, { backgroundColor: CANDY[color][1] }]} />
        <T size={15} weight="heavy" color={CANDY[color][1]}>
          {label.toUpperCase()}
        </T>
      </View>
      <View style={[styles.box, { backgroundColor: t.card, borderColor: t.border }]}>{children}</View>
    </View>
  );
}

function Choice({
  icon,
  title,
  subtitle,
  selected,
  disabled,
  onPress,
  color,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  color: keyof typeof CANDY;
}) {
  const t = useAppTheme();
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { borderColor: selected ? CANDY[color][1] : t.border, backgroundColor: selected ? `${CANDY[color][1]}18` : 'transparent' },
        disabled && { opacity: 0.4 },
        pressed && { opacity: 0.7 },
      ]}>
      <View style={[styles.choiceIcon, { backgroundColor: CANDY[color][1] }]}>
        <Icon name={icon} size={22} color="#FFFFFF" strokeWidth={2.6} />
      </View>
      <T size={17} weight="title">
        {title}
      </T>
      <T size={13} color={t.subtext} style={{ textAlign: 'center' }}>
        {subtitle}
      </T>
      {selected ? (
        <View style={[styles.tick, { backgroundColor: CANDY[color][1] }]}>
          <Icon name="check" size={14} color="#FFFFFF" strokeWidth={3} />
        </View>
      ) : null}
    </Pressable>
  );
}

function Pill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { borderColor: selected ? '#1A6FA8' : t.border, backgroundColor: selected ? '#1A6FA8' : 'transparent' },
        pressed && { opacity: 0.7 },
      ]}>
      <T size={15} weight="bold" color={selected ? '#FFFFFF' : t.text}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boxHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  box: { borderRadius: 20, borderWidth: 1, padding: 16 },
  row: { flexDirection: 'row', gap: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  choice: { flex: 1, alignItems: 'center', gap: 6, borderWidth: 2.5, borderRadius: 18, padding: 16, minHeight: 130, justifyContent: 'center' },
  choiceIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  tick: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pill: { borderWidth: 2, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  start: {
    marginTop: 26,
    backgroundColor: '#16A34A',
    borderRadius: 999,
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
