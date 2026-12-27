import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { PinBadge } from '@/components/app/pin-badge';
import { Card, Icon, Screen, Section, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { useProgress, xpToStars } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { getPins } from '@/content/pins';
import { buildEquippedOutfit } from '@/content/finItems';

export default function RewardsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { totalStarsEarned, availableStars, equippedFinItemKeys, masteryByStrategy } = useRewardsState();
  const { totalXP, streakDays, dailyXP, strategyAttempts, gameStats } = useProgress();

  const equippedOutfit = buildEquippedOutfit(equippedFinItemKeys) ?? undefined;

  // Pins (achievement badges) — the same catalog shown on Progress, resolved against real progress.
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const stars = xpToStars(totalXP);
  const pins = getPins({
    totalXP, streakDays, stars, gamesPlayed, masteryByStrategy,
    attemptsTotal: Object.values(strategyAttempts).reduce((n, v) => n + v, 0),
    distinctGames: Object.keys(gameStats).length,
    perfectGames: Object.values(gameStats).filter((g) => g.bestStars >= 3).length,
    daysPracticed: dailyXP.length,
  });
  const earnedCount = pins.filter((p) => p.earned).length;
  // Earned first, so the kid sees what they've won before the locked ones.
  const ordered = [...pins].sort((a, b) => Number(b.earned) - Number(a.earned));

  return (
    <Screen title="Rewards" subtitle="Earn badges for every practice session!">
      {/* Stars balance + store entry */}
      <Card style={{ padding: 16 }} tint="yellow">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={styles.starCircle}>
            <Icon name="star" size={26} color="#F59E0B" fill strokeWidth={1.5} />
          </View>
          <View style={{ flex: 1 }}>
            <T size={32} weight="title">
              {availableStars}
            </T>
            <T size={13} color={t.subtext}>
              stars to spend · {totalStarsEarned} earned all-time
            </T>
          </View>
          <Bouncy onPress={() => router.push('/closet')} accessibilityLabel="Open the store">
            <View style={[styles.storeBtn, { backgroundColor: CANDY.purple[1] }]}>
              <T size={14} weight="heavy" color="#FFFFFF">
                View Store
              </T>
              <Icon name="chevron" size={16} color="#FFFFFF" strokeWidth={3} />
            </View>
          </Bouncy>
        </View>
      </Card>

      {/* Your Pins — the achievement badge collection */}
      <Section label="Your pins" color="purple">
        <Card>
          <View style={styles.pinsHead}>
            <T size={14} weight="bold" color={t.subtext}>
              {earnedCount} of {pins.length} earned
            </T>
            <Bouncy onPress={() => router.push('/pins')} accessibilityLabel="See all pins">
              <View style={[styles.viewAll, { borderColor: t.border }]}>
                <T size={13} weight="heavy" color={CANDY.purple[1]}>
                  View All
                </T>
                <Icon name="chevron" size={14} color={CANDY.purple[1]} strokeWidth={3} />
              </View>
            </Bouncy>
          </View>
          <View style={styles.pinGrid}>
            {ordered.map((p) => (
              <Pressable key={p.key} onPress={() => router.push('/pins')} style={({ pressed }) => [styles.pinCell, { opacity: pressed ? 0.8 : 1 }]}>
                <PinBadge pin={p} size={84} showLabel />
              </Pressable>
            ))}
          </View>
        </Card>
      </Section>

      {/* Fin's Closet CTA */}
      <Section label="Fin's closet" color="pink">
        <Pressable onPress={() => router.push('/closet')} accessibilityLabel="Open Fin's Closet">
          {({ pressed }) => (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, opacity: pressed ? 0.7 : 1 }} tint="pink">
              <View style={styles.closetPreview}>
                <Character kind="fin" size={76} action="wave" outfit={equippedOutfit} still />
              </View>
              <View style={{ flex: 1 }}>
                <T size={20} weight="title">
                  Fin&apos;s Closet
                </T>
                <T size={14} color={t.subtext}>
                  Spend your stars — unlock hats, outfits &amp; more. Dress Fin up!
                </T>
              </View>
              <Icon name="chevron" size={24} color={CANDY.pink[1]} strokeWidth={2.8} />
            </Card>
          )}
        </Pressable>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  starCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 999 },
  pinsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  viewAll: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFFFF', borderWidth: 2, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  pinGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'flex-start' },
  pinCell: { alignItems: 'center' },
  closetPreview: { width: 88, height: 88, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
