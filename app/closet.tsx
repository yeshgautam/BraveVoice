// Fin's Closet — dress up the real vector Fin. A big live preview on a podium up top, icon category
// tabs, and a grid where EVERY card shows the actual SVG Fin wearing that item (not an emoji, not a
// stock penguin). Everything renders on the real Character via its `outfit` prop (see
// content/finItems.ts → buildEquippedOutfit / outfitForItem), so what you see is exactly how Fin
// looks across the app. Keeps our glass theme — layout polish borrowed from the design mockup.

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy, GlassBackground } from '@/components/app/glass';
import { Icon, IconName, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import {
  backgroundGradientForEquipped,
  buildEquippedOutfit,
  FIN_ITEM_CATEGORY_LABELS,
  FIN_ITEMS,
  FinItemCategory,
  outfitForItem,
} from '@/content/finItems';
import { useRewardsState } from '@/contexts/rewards-context';

const INK = '#1A2A3A';
const BRAND = '#2F7DD1';
const WEARABLE: FinItemCategory[] = ['top', 'color', 'pattern', 'hat', 'accessory'];

// Match the mockup order (Outfits first) and give each tab a real glyph.
const TAB_ORDER: FinItemCategory[] = ['top', 'hat', 'color', 'pattern', 'accessory', 'background'];
const TAB_ICON: Record<FinItemCategory, IconName> = {
  top: 'shirt',
  hat: 'hat',
  color: 'brush',
  pattern: 'star',
  accessory: 'glasses',
  background: 'mountain',
};

export default function ClosetScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const { availableStars, unlockedFinItemKeys, equippedFinItemKeys, unlockFinItem, toggleEquipFinItem } = useRewardsState();

  const [cat, setCat] = useState<FinItemCategory>('top');
  const items = useMemo(() => FIN_ITEMS.filter((i) => i.category === cat), [cat]);

  const outfit = buildEquippedOutfit(equippedFinItemKeys) ?? undefined;
  const bg = backgroundGradientForEquipped(equippedFinItemKeys);
  const previewColors: [string, string] = bg ?? ['#F3EEFF', '#E6F3FB'];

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

  const previewSize = Math.min(landscape ? height * 0.4 : width * 0.5, 230);
  const anythingOn = WEARABLE.some((s) => equippedFinItemKeys[s]);

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={styles.topBar}>
          <Bouncy onPress={() => router.back()} accessibilityLabel="Close closet">
            <View style={[styles.square, { backgroundColor: '#FFFFFF', borderColor: t.border }]}>
              <Icon name="back" size={26} color={INK} strokeWidth={2.6} />
            </View>
          </Bouncy>
          <View style={{ alignItems: 'center' }}>
            <T size={25} weight="title" color={INK}>
              Fin&apos;s Closet
            </T>
            <T size={12.5} weight="bold" color={t.subtext}>
              Dress up Fin for your next adventure!
            </T>
          </View>
          <View style={[styles.starPill, { backgroundColor: `${CANDY.yellow[1]}26` }]}>
            <Icon name="star" size={16} color="#E7A900" fill strokeWidth={1.5} />
            <T size={17} weight="heavy" color="#B8860B">
              {availableStars}
            </T>
          </View>
        </View>

        {/* Live preview — real Fin on a podium */}
        <LinearGradient colors={previewColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.preview}>
          <View style={styles.podiumWrap}>
            <View style={[styles.podium, { width: previewSize * 0.72, height: previewSize * 0.15 }]} />
            <Character kind="fin" size={previewSize} action="wave" outfit={outfit} />
          </View>
          {anythingOn ? (
            <Pressable onPress={undressAll} style={styles.undress} accessibilityLabel="Take everything off">
              <Icon name="close" size={15} color="#FFFFFF" strokeWidth={2.8} />
              <T size={13} weight="heavy" color="#FFFFFF">
                Take it all off
              </T>
            </Pressable>
          ) : null}
        </LinearGradient>

        {/* Category tabs — icon + label, horizontally scrollable */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
          style={styles.tabsScroll}>
          {TAB_ORDER.map((c) => {
            const on = c === cat;
            return (
              <Bouncy key={c} onPress={() => setCat(c)} accessibilityLabel={FIN_ITEM_CATEGORY_LABELS[c]}>
                <View style={[styles.tab, { backgroundColor: on ? BRAND : '#FFFFFF', borderColor: on ? BRAND : t.border }]}>
                  <Icon name={TAB_ICON[c]} size={17} color={on ? '#FFFFFF' : BRAND} strokeWidth={2.2} />
                  <T size={14} weight="heavy" color={on ? '#FFFFFF' : INK}>
                    {FIN_ITEM_CATEGORY_LABELS[c]}
                  </T>
                </View>
              </Bouncy>
            );
          })}
        </ScrollView>

        {/* Item grid — each card shows the real Fin wearing the item */}
        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {items.map((item) => {
            const owned = unlockedFinItemKeys.includes(item.key);
            const equipped = equippedFinItemKeys[item.category] === item.key;
            const canAfford = availableStars >= item.cost;
            const locked = !owned;
            const isScene = item.category === 'background';
            return (
              <Pressable
                key={item.key}
                onPress={() => onPressItem(item.key, item.cost)}
                disabled={locked && !canAfford}
                style={({ pressed }) => [
                  styles.item,
                  {
                    backgroundColor: equipped ? `${CANDY.green[1]}14` : '#FFFFFF',
                    borderColor: equipped ? CANDY.green[1] : t.border,
                    borderWidth: equipped ? 3 : 2,
                    opacity: locked && !canAfford ? 0.55 : pressed ? 0.75 : 1,
                  },
                ]}>
                {/* Fin preview tile */}
                {isScene ? (
                  <LinearGradient colors={item.bg ?? previewColors} style={styles.finTile} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    <Character kind="fin" size={64} action="idle" still />
                  </LinearGradient>
                ) : (
                  <View style={[styles.finTile, { backgroundColor: t.track }]}>
                    <Character kind="fin" size={84} action="idle" still outfit={outfitForItem(item)} />
                  </View>
                )}

                {/* Corner badge: check when worn, lock when locked */}
                {equipped ? (
                  <View style={[styles.corner, { backgroundColor: CANDY.green[1] }]}>
                    <Icon name="check" size={13} color="#FFFFFF" strokeWidth={3.2} />
                  </View>
                ) : locked ? (
                  <View style={[styles.corner, { backgroundColor: 'rgba(26,42,58,0.55)' }]}>
                    <Icon name="lock" size={12} color="#FFFFFF" strokeWidth={2.6} />
                  </View>
                ) : null}

                <T size={13} weight="bold" numberOfLines={1} color={INK} style={{ textAlign: 'center' }}>
                  {item.name}
                </T>

                {equipped ? (
                  <View style={[styles.statePill, { backgroundColor: CANDY.green[1] }]}>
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
                  <View style={[styles.statePill, { backgroundColor: canAfford ? CANDY.purple[1] : t.track, flexDirection: 'row', gap: 3 }]}>
                    <Icon name="star" size={11} color={canAfford ? '#FFFFFF' : t.subtext} fill strokeWidth={1.5} />
                    <T size={12} weight="heavy" color={canAfford ? '#FFFFFF' : t.subtext}>
                      {item.cost}
                    </T>
                  </View>
                )}
              </Pressable>
            );
          })}
          <View style={{ height: 28, width: '100%' }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10 },
  square: { width: 50, height: 50, borderRadius: 15, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  starPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999 },
  preview: {
    marginHorizontal: 18,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    minHeight: 210,
    overflow: 'hidden',
  },
  podiumWrap: { alignItems: 'center', justifyContent: 'flex-end' },
  podium: {
    position: 'absolute',
    bottom: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.4)',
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
  tabsScroll: { flexGrow: 0 },
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingVertical: 14 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 18, justifyContent: 'space-between' },
  item: { width: '31%', alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 18 },
  finTile: { width: '100%', aspectRatio: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  corner: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statePill: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 2 },
});
