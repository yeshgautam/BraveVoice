import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Card, Icon, Screen, Section, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { useRewardsState } from '@/contexts/rewards-context';
import { buildEquippedOutfit, FIN_ITEMS, outfitForItem } from '@/content/finItems';

export default function RewardsScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { totalStarsEarned, availableStars, unlockedFinItemKeys, equippedFinItemKeys } = useRewardsState();
  const equippedOutfit = buildEquippedOutfit(equippedFinItemKeys) ?? undefined;
  const ownedCount = unlockedFinItemKeys.length;

  // Store preview: a spread across the catalog, cheapest first.
  const rewards = [...FIN_ITEMS].sort((a, b) => a.cost - b.cost).slice(0, 12);

  return (
    <Screen title="Rewards" subtitle="Earn treasures for every practice session!">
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

      {/* Your Rewards — horizontal carousel of Fin-worn items */}
      <Section label="Your rewards" color="purple">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingVertical: 2, paddingRight: 10 }}>
          {rewards.map((item) => {
            const owned = unlockedFinItemKeys.includes(item.key);
            const isScene = item.category === 'background';
            return (
              <Pressable
                key={item.key}
                onPress={() => router.push('/closet')}
                style={({ pressed }) => [styles.rewardCard, { backgroundColor: '#FFFFFF', borderColor: t.border, opacity: pressed ? 0.8 : 1 }]}>
                {isScene ? (
                  <LinearGradient colors={item.bg ?? ['#EEF2F7', '#DCE3EC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rewardTile}>
                    <Character kind="fin" size={110} action="idle" still />
                  </LinearGradient>
                ) : (
                  <View style={[styles.rewardTile, { backgroundColor: t.track }]}>
                    <Character kind="fin" size={122} action="idle" still outfit={outfitForItem(item)} />
                  </View>
                )}
                <T size={13} weight="bold" numberOfLines={1} color={t.text} style={{ textAlign: 'center' }}>
                  {item.name}
                </T>
                {owned ? (
                  <View style={[styles.costPill, { backgroundColor: CANDY.green[1] }]}>
                    <T size={12} weight="heavy" color="#FFFFFF">
                      Owned
                    </T>
                  </View>
                ) : (
                  <View style={[styles.costPill, { backgroundColor: `${CANDY.yellow[1]}2A`, flexDirection: 'row', gap: 3 }]}>
                    <Icon name="star" size={11} color="#B8860B" fill strokeWidth={1.5} />
                    <T size={12} weight="heavy" color="#B8860B">
                      {item.cost}
                    </T>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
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
  starCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 999 },
  rewardCard: { width: 132, alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 18, borderWidth: 2 },
  rewardTile: { width: '100%', aspectRatio: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  costPill: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  closetPreview: { width: 88, height: 88, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
