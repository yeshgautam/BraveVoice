import { Pressable, View } from 'react-native';

import { ProgressBar } from '@/components/app/grownup';
import { Card, Screen, Section, T } from '@/components/app/ui';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { MasteryTier, useRewardsState } from '@/contexts/rewards-context';
import { STRATEGIES, STRATEGY_META } from '@/contexts/strategy-context';
import { FIN_ITEMS } from '@/content/finItems';

const TIER_MEDAL: Record<MasteryTier, string> = { bronze: '🥉', silver: '🥈', gold: '🥇' };
const TIER_LABEL: Record<MasteryTier, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };

export default function RewardsScreen() {
  const t = useAppTheme();
  const {
    totalStarsEarned,
    availableStars,
    masteryByStrategy,
    unlockedFinItemKeys,
    equippedFinItemKeys,
    unlockFinItem,
    toggleEquipFinItem,
  } = useRewardsState();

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

      <Section label="Fin's closet" color="pink" right={`${availableStars} ⭐`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {FIN_ITEMS.map((item) => {
            const owned = unlockedFinItemKeys.includes(item.key);
            const equipped = equippedFinItemKeys[item.category] === item.key;
            const canAfford = availableStars >= item.cost;
            return (
              <Card key={item.key} style={{ width: '31%', alignItems: 'center', gap: 6, padding: 14 }}>
                <T size={38}>{item.icon}</T>
                <T size={13} weight="bold" numberOfLines={1}>
                  {item.name}
                </T>
                {owned ? (
                  <Pressable
                    onPress={() => toggleEquipFinItem(item.key)}
                    style={({ pressed }) => [
                      pill,
                      { backgroundColor: equipped ? CANDY.green[1] : t.track },
                      pressed && { opacity: 0.6 },
                    ]}>
                    <T size={12} weight="heavy" color={equipped ? '#FFFFFF' : t.label}>
                      {equipped ? 'Wearing' : 'Wear'}
                    </T>
                  </Pressable>
                ) : (
                  <Pressable
                    disabled={!canAfford}
                    onPress={() => unlockFinItem(item.key)}
                    style={({ pressed }) => [
                      pill,
                      { backgroundColor: canAfford ? CANDY.purple[1] : t.track },
                      pressed && { opacity: 0.6 },
                    ]}>
                    <T size={12} weight="heavy" color={canAfford ? '#FFFFFF' : t.subtext}>
                      {item.cost} ⭐
                    </T>
                  </Pressable>
                )}
              </Card>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}

const pill = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  borderRadius: 999,
  paddingHorizontal: 14,
  paddingVertical: 7,
  marginTop: 2,
};
