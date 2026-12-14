import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ProgressBar } from '@/components/app/grownup';
import { Card, Icon, Screen, Section, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { MasteryTier, useRewardsState } from '@/contexts/rewards-context';
import { STRATEGIES, STRATEGY_META } from '@/contexts/strategy-context';
import { buildEquippedOutfit } from '@/content/finItems';

const TIER_MEDAL: Record<MasteryTier, string> = { bronze: '🥉', silver: '🥈', gold: '🥇' };
const TIER_LABEL: Record<MasteryTier, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };

export default function RewardsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { totalStarsEarned, availableStars, masteryByStrategy, unlockedFinItemKeys, equippedFinItemKeys } =
    useRewardsState();
  const equippedOutfit = buildEquippedOutfit(equippedFinItemKeys);
  const ownedCount = unlockedFinItemKeys.length;

  return (
    <Screen title="Rewards" subtitle="Earn treasures for every practice session.">
      {/* Star balance */}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 }} tint="yellow">
        <T size={44}>⭐</T>
        <View style={{ flex: 1 }}>
          <T size={34} weight="title">
            {availableStars}
          </T>
          <T size={14} color={t.subtext}>
            stars to spend · {totalStarsEarned} earned all-time
          </T>
        </View>
      </Card>

      <Section label="Strategy mastery" color="teal">
        <Card padded>
          {STRATEGIES.map((s, i) => {
            const m = masteryByStrategy[s.key];
            const meta = STRATEGY_META[s.key];
            const pct = m.nextTierThreshold
              ? Math.round(((m.attempts - m.currentTierFloor) / (m.nextTierThreshold - m.currentTierFloor)) * 100)
              : 100;
            return (
              <View key={s.key} style={{ gap: 7, marginTop: i ? 18 : 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <T size={16} weight="bold">
                    {meta.icon}  {meta.label}
                  </T>
                  <T size={14} weight="heavy" color={t.subtext}>
                    {TIER_MEDAL[m.tier]} {TIER_LABEL[m.tier]}
                  </T>
                </View>
                <ProgressBar value={pct} color={CANDY.teal[1]} />
                <T size={12} color={t.subtext}>
                  {m.nextTier ? `${m.remainingToNextTier} more wins to ${TIER_LABEL[m.nextTier]}` : 'Mastered! 🎉'}
                </T>
              </View>
            );
          })}
        </Card>
      </Section>

      <Section label="Fin's closet" color="pink">
        <Pressable onPress={() => router.push('/closet')} accessibilityLabel="Open Fin's Closet">
          {({ pressed }) => (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, opacity: pressed ? 0.7 : 1 }} tint="pink">
              <View style={styles.closetPreview}>
                <Character kind="fin" size={76} action="wave" outfit={equippedOutfit ?? undefined} still />
              </View>
              <View style={{ flex: 1 }}>
                <T size={20} weight="title">Fin&apos;s Closet</T>
                <T size={14} color={t.subtext}>
                  {ownedCount > 0 ? `${ownedCount} items unlocked — dress Fin up!` : 'Unlock hats, outfits & more. Dress Fin up!'}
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
  closetPreview: {
    width: 88,
    height: 88,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
