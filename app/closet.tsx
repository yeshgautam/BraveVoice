// Fin's Closet — dress up the real vector Fin, Subway-Surfers style. A big live preview up top,
// category tabs, and a grid of cosmetics you buy with stars and wear. Everything renders on the
// actual SVG Character via its `outfit` prop (see content/finItems.ts → buildEquippedOutfit), so
// what you see here is exactly how Fin looks across the app once we propagate the equipped outfit.

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import {
  backgroundGradientForEquipped,
  buildEquippedOutfit,
  FIN_ITEM_CATEGORIES,
  FIN_ITEM_CATEGORY_LABELS,
  FIN_ITEMS,
  FinItemCategory,
} from '@/content/finItems';
import { useRewardsState } from '@/contexts/rewards-context';

const INK = '#1A2A3A';
const BRAND = '#1A6FA8';
const WEARABLE: FinItemCategory[] = ['top', 'color', 'pattern', 'hat', 'accessory'];

export default function ClosetScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const { availableStars, unlockedFinItemKeys, equippedFinItemKeys, unlockFinItem, toggleEquipFinItem } = useRewardsState();

  const [cat, setCat] = useState<FinItemCategory>('hat');
  const items = useMemo(() => FIN_ITEMS.filter((i) => i.category === cat), [cat]);

  const outfit = buildEquippedOutfit(equippedFinItemKeys) ?? undefined;
  const bg = backgroundGradientForEquipped(equippedFinItemKeys);
  const previewColors: [string, string] = bg ?? ['#EAF4FF', '#D7E9FB'];

  // Auto-wear a freshly bought item once the unlock lands in state (one tap to buy+wear).
  const pendingEquip = useRef<string | null>(null);
  useEffect(() => {
    const k = pendingEquip.current;
    if (k && unlockedFinItemKeys.includes(k)) {
      toggleEquipFinItem(k);
      pendingEquip.current = null;
    }
  }, [unlockedFinItemKeys, toggleEquipFinItem]);

  const onPressItem = (key: string, cost: number) => {
    if (unlockedFinItemKeys.includes(key)) {
      toggleEquipFinItem(key);
      return;
    }
    if (availableStars >= cost) {
      pendingEquip.current = key;
      unlockFinItem(key);
    }
  };

  const undressAll = () => {
    for (const slot of WEARABLE) {
      const k = equippedFinItemKeys[slot];
      if (k) toggleEquipFinItem(k);
    }
  };

  const previewSize = Math.min(landscape ? height * 0.42 : width * 0.52, 240);
  const anythingOn = WEARABLE.some((s) => equippedFinItemKeys[s]);

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.topBar}>
          <Bouncy onPress={() => router.back()} accessibilityLabel="Close closet">
            <View style={[styles.square, { backgroundColor: '#FFFFFF', borderColor: t.border }]}>
              <Icon name="close" size={28} color={INK} strokeWidth={2.6} />
            </View>
          </Bouncy>
          <T size={26} weight="title" color={INK}>
            Fin&apos;s Closet
          </T>
          <View style={[styles.starPill, { backgroundColor: `${CANDY.yellow[1]}22` }]}>
            <T size={18} weight="heavy" color="#B8860B">
              ⭐ {availableStars}
            </T>
          </View>
        </View>

        {/* Live preview */}
        <LinearGradient colors={previewColors} style={styles.preview}>
          <Character kind="fin" size={previewSize} action="wave" outfit={outfit} />
          {anythingOn ? (
            <Pressable onPress={undressAll} style={styles.undress} accessibilityLabel="Take everything off">
              <Icon name="close" size={15} color="#FFFFFF" strokeWidth={2.8} />
              <T size={13} weight="heavy" color="#FFFFFF">
                Take it all off
              </T>
            </Pressable>
          ) : null}
        </LinearGradient>

        {/* Category tabs */}
        <View style={styles.tabs}>
          {FIN_ITEM_CATEGORIES.map((c) => {
            const on = c === cat;
            return (
              <Bouncy key={c} onPress={() => setCat(c)} accessibilityLabel={FIN_ITEM_CATEGORY_LABELS[c]}>
                <View style={[styles.tab, { backgroundColor: on ? BRAND : '#FFFFFF', borderColor: on ? BRAND : t.border }]}>
                  <T size={14} weight="heavy" color={on ? '#FFFFFF' : INK}>
                    {FIN_ITEM_CATEGORY_LABELS[c]}
                  </T>
                </View>
              </Bouncy>
            );
          })}
        </View>

        {/* Item grid */}
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {items.map((item) => {
            const owned = unlockedFinItemKeys.includes(item.key);
            const equipped = equippedFinItemKeys[item.category] === item.key;
            const canAfford = availableStars >= item.cost;
            const locked = !owned;
            return (
              <Pressable
                key={item.key}
                onPress={() => onPressItem(item.key, item.cost)}
                disabled={locked && !canAfford}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: '#FFFFFF',
                    borderColor: equipped ? CANDY.green[1] : t.border,
                    borderWidth: equipped ? 3 : 2,
                    opacity: locked && !canAfford ? 0.5 : pressed ? 0.7 : 1,
                  },
                ]}>
                <T size={40}>{item.icon}</T>
                <T size={13} weight="bold" numberOfLines={1} style={{ textAlign: 'center' }}>
                  {item.name}
                </T>
                {equipped ? (
                  <View style={[styles.statePill, { backgroundColor: CANDY.green[1] }]}>
                    <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3} />
                    <T size={12} weight="heavy" color="#FFFFFF">
                      Wearing
                    </T>
                  </View>
                ) : owned ? (
                  <View style={[styles.statePill, { backgroundColor: t.track }]}>
                    <T size={12} weight="heavy" color={t.label}>
                      Wear
                    </T>
                  </View>
                ) : (
                  <View style={[styles.statePill, { backgroundColor: canAfford ? CANDY.purple[1] : t.track }]}>
                    <T size={12} weight="heavy" color={canAfford ? '#FFFFFF' : t.subtext}>
                      {item.cost} ⭐
                    </T>
                  </View>
                )}
              </Pressable>
            );
          })}
          <View style={{ height: 24, width: '100%' }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10 },
  square: { width: 50, height: 50, borderRadius: 15, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  starPill: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
  preview: {
    marginHorizontal: 18,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    minHeight: 220,
    overflow: 'hidden',
  },
  undress: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 14 },
  tab: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18, justifyContent: 'space-between' },
  item: { width: '31%', alignItems: 'center', gap: 8, paddingVertical: 16, paddingHorizontal: 8, borderRadius: 18 },
  statePill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 2 },
});
