// Self-Grade Games — a testing tool: play every playable game and grade it 1–3 stars. Grades are
// saved in the app's key-value store (same key as before) so they survive restarts. Reached from
// Parent Settings → Self-Grade Games.

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { GameBadge } from '@/components/app/game-badge';
import { BRAND, Pill, ProgressBar } from '@/components/app/grownup';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { PLAYABLE } from '@/components/games/registry';
import { useAppTheme } from '@/constants/app-theme';
import { GAME_BY_ID } from '@/constants/games';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

const STORAGE_KEY = 'selfGradeGames';
const GAMES = Object.keys(PLAYABLE)
  .map((id) => GAME_BY_ID[id])
  .filter(Boolean)
  .sort((a, b) => a.n - b.n);

function loadGrades(): Record<string, number> {
  try {
    return JSON.parse(getIdentityValue(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export default function SelfGradeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const [grades, setGrades] = useState<Record<string, number>>(loadGrades);

  const setGrade = (key: string, stars: number) =>
    setGrades((prev) => {
      const next = { ...prev, [key]: stars };
      try {
        setIdentityValue(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable — grade only lasts this session.
      }
      return next;
    });

  const graded = GAMES.filter((g) => (grades[g.id] ?? 0) > 0).length;

  return (
    <Screen
      title="Self-Grade Games"
      subtitle="Play each game, then give it 1–3 stars. Tap a star again to clear it."
      back>
      <Card padded style={styles.summary}>
        <T size={22} weight="title">
          {graded} of {GAMES.length} graded
        </T>
        <ProgressBar value={(graded / GAMES.length) * 100} color={BRAND} height={12} />
      </Card>

      <Card>
        {GAMES.map((g, i) => {
          const value = grades[g.id] ?? 0;
          return (
            <View
              key={g.id}
              style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline }]}>
              <GameBadge badge={g.badge} id={`grade-${g.id}`} size={56} />
              <View style={{ flex: 1, gap: 2 }}>
                <T size={19} weight="titleSoft">
                  {g.name}
                </T>
                <T size={14} color={t.subtext} numberOfLines={1}>
                  {g.how}
                </T>
              </View>
              <Bouncy onPress={() => router.push(`/play/${g.id}`)} accessibilityLabel={`Play ${g.name}`}>
                <View style={styles.play}>
                  <Icon name="games" size={18} color="#FFFFFF" strokeWidth={2.4} />
                  <T size={15} weight="heavy" color="#FFFFFF">
                    Play
                  </T>
                </View>
              </Bouncy>
              <View style={styles.stars}>
                {[1, 2, 3].map((n) => (
                  <Bouncy
                    key={n}
                    waitForFlip={false}
                    onPress={() => setGrade(g.id, value === n ? 0 : n)}
                    accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
                    <View style={styles.star}>
                      <Icon name="star" size={30} color={n <= value ? '#F5B301' : t.track} />
                    </View>
                  </Bouncy>
                ))}
              </View>
            </View>
          );
        })}
      </Card>
      <View style={{ alignItems: 'center', marginTop: 18 }}>
        <Pill label="More games appear here as they're built" color={BRAND} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: 12, marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 18 },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BRAND,
    borderRadius: 22,
    paddingHorizontal: 18,
    height: 44,
  },
  stars: { flexDirection: 'row' },
  star: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
