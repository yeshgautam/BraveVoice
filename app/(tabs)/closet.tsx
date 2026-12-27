// Fin's Closet — faithful reproduction of the design mockup (marketing/mockups/closet-ipad.html):
// pastel background, a left preview panel on an icy podium + "My Collection", and a right side with
// category tab pills and a 3-up grid where EVERY card shows the real vector Fin wearing that item
// (via content/finItems.ts → outfitForItem / buildEquippedOutfit). Two-column on wide screens,
// stacked on phones. All data is real (rewards context).

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Character } from '@/components/characters/character';
import {
  backgroundGradientForEquipped,
  buildEquippedOutfit,
  FIN_ITEM_CATEGORY_LABELS,
  FIN_ITEMS,
  FinItemCategory,
  outfitForItem,
} from '@/content/finItems';
import { useRewardsState } from '@/contexts/rewards-context';

const C = {
  bg: '#F3F1FC', lav: '#DCD3FC', mint: '#BDF2E9', pink: '#F8D8EB', paleblue: '#D8E9FF',
  purple: '#9560F5', dpurple: '#7143D5', navy: '#24234E', sub: '#77758F',
  blue: '#4EA0EE', green: '#36CBA5', gold: '#FFC84A', track: '#E4E3F1',
};
const F = { black: 'Nunito_900Black', x: 'Nunito_800ExtraBold', b: 'Nunito_700Bold' };
const shadow = { shadowColor: '#4B4182', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 };
const WEARABLE: FinItemCategory[] = ['top', 'color', 'pattern', 'hat', 'accessory'];
const TAB_ORDER: FinItemCategory[] = ['top', 'hat', 'color', 'pattern', 'accessory', 'background'];

function Txt({ f = F.b, s = 15, c = C.navy, style, children, numberOfLines }: any) {
  return <Text numberOfLines={numberOfLines} style={[{ fontFamily: f, fontSize: s, color: c }, style]}>{children}</Text>;
}

function TabIcon({ cat, color }: { cat: FinItemCategory; color: string }) {
  const p: Record<FinItemCategory, React.ReactNode> = {
    top: <Path d="M8.5 3.5 4 6.5l2 3.5 2-1.1V20.5h8V8.9l2 1.1 2-3.5-4.5-3M8.5 3.5a3.5 3.5 0 0 0 7 0" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />,
    hat: <Path d="M4 16h16M6 16c0-5 2-9 6-9s6 4 6 9" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />,
    color: <><Path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h1a3 3 0 0 0 3-3 8 8 0 0 0-8-6z" fill="none" stroke={color} strokeWidth={2.2} /><Circle cx="7.5" cy="11.5" r="1.3" fill={color} /><Circle cx="12" cy="8.5" r="1.3" fill={color} /><Circle cx="16" cy="11" r="1.3" fill={color} /></>,
    pattern: <Path d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 5.9L12 16.9 6.6 19.1l1.3-5.9-4.5-4 6-.6z" fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />,
    accessory: <><Circle cx="7" cy="14" r="4" fill="none" stroke={color} strokeWidth={2.2} /><Circle cx="17" cy="14" r="4" fill="none" stroke={color} strokeWidth={2.2} /><Path d="M11 14h2M3 11l2-2M21 11l-2-2" stroke={color} strokeWidth={2.2} strokeLinecap="round" /></>,
    background: <Path d="M3 19l6-9 4 5 3-4 5 8z" fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />,
  };
  return <Svg width={20} height={20} viewBox="0 0 24 24">{p[cat]}</Svg>;
}

function Sparkle({ style, size = 24, color = '#BBD7F5' }: any) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" style={style}><Path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6z" fill={color} /></Svg>;
}

export default function ClosetScreen() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 820;
  const { availableStars, unlockedFinItemKeys, equippedFinItemKeys, unlockFinItem, toggleEquipFinItem } = useRewardsState();

  const [cat, setCat] = useState<FinItemCategory>('top');
  const items = useMemo(() => FIN_ITEMS.filter((i) => i.category === cat), [cat]);
  const outfit = buildEquippedOutfit(equippedFinItemKeys) ?? undefined;
  const bg = backgroundGradientForEquipped(equippedFinItemKeys);
  const previewColors: [string, string] = bg ?? ['#EDF4FF', '#CFE6FB'];

  const pendingEquip = useRef<string | null>(null);
  useEffect(() => {
    const k = pendingEquip.current;
    if (k && unlockedFinItemKeys.includes(k)) { toggleEquipFinItem(k); pendingEquip.current = null; }
  }, [unlockedFinItemKeys, toggleEquipFinItem]);

  const onPressItem = (key: string, cost: number) => {
    if (unlockedFinItemKeys.includes(key)) { toggleEquipFinItem(key); return; }
    if (availableStars >= cost) { pendingEquip.current = key; unlockFinItem(key); }
  };
  const undressAll = () => { for (const slot of WEARABLE) { const k = equippedFinItemKeys[slot]; if (k) toggleEquipFinItem(k); } };
  const anythingOn = WEARABLE.some((s) => equippedFinItemKeys[s]);

  const equippedTop = FIN_ITEMS.find((i) => i.key === equippedFinItemKeys.top)
    ?? FIN_ITEMS.find((i) => WEARABLE.some((s) => i.key === equippedFinItemKeys[s]));

  const previewSize = Math.min(wide ? height * 0.42 : width * 0.52, wide ? 320 : 230);

  // Size the grid Fin to fill its card. The art fills ~84% of its square canvas, so passing the
  // tile's own pixel width (×1.08, clipped by the tile's overflow:hidden) makes Fin sit big and
  // centered instead of floating tiny in empty space.
  const contentW = width - (wide ? 64 : 36);
  const rightW = wide ? contentW - contentW * 0.38 - 24 : contentW;
  const tileInner = Math.max(80, rightW * 0.31 - 16); // item width 31% minus its 8px side padding
  const gridFin = Math.round(tileInner * 1.08);
  const sceneFin = Math.round(tileInner * 0.98);

  const Preview = (
    <LinearGradient colors={previewColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.preview, { minHeight: wide ? previewSize + 140 : 230 }]}>
      <Sparkle style={{ position: 'absolute', left: 24, top: 30 }} size={28} color="#BBD7F5" />
      <Sparkle style={{ position: 'absolute', right: 30, top: 54 }} size={20} color="#CFE2F7" />
      <Sparkle style={{ position: 'absolute', right: 44, bottom: 120 }} size={24} color="#BBD7F5" />
      <View style={{ alignItems: 'center', justifyContent: 'flex-end' }}>
        <View style={[styles.platform, { width: previewSize * 0.72, height: previewSize * 0.16 }]} />
        <Character kind="fin" size={previewSize} action="wave" outfit={outfit} />
      </View>
      {anythingOn ? (
        <Pressable onPress={undressAll} style={styles.undress} accessibilityLabel="Take everything off">
          <Svg width={15} height={15} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={C.dpurple} strokeWidth={2.8} strokeLinecap="round" /></Svg>
          <Txt f={F.x} s={16} c={C.dpurple}>Take it all off</Txt>
        </Pressable>
      ) : null}
    </LinearGradient>
  );

  const Collection = (
    <View style={[styles.coll, shadow]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Svg width={18} height={18} viewBox="0 0 24 24"><Circle cx="12" cy="12" r="9" fill={C.purple} /></Svg>
        <Txt f={F.x} s={17} c={C.dpurple}>My Collection</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 70, height: 70, borderRadius: 18, backgroundColor: '#F3F0FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Character kind="fin" size={60} action="idle" still outfit={outfit} />
        </View>
        <View>
          <Txt f={F.x} s={20}>{equippedTop?.name ?? 'Just Fin'}</Txt>
          {anythingOn ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E6E0FB', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 6, alignSelf: 'flex-start' }}>
              <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12l5 5L20 7" fill="none" stroke={C.dpurple} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>
              <Txt f={F.x} s={14} c={C.dpurple}>Equipped</Txt>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );

  const Right = (
    <View style={{ flex: 1 }}>
      {/* category tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 2 }}>
        {TAB_ORDER.map((c2) => {
          const on = c2 === cat;
          return (
            <Pressable key={c2} onPress={() => setCat(c2)} style={[styles.tab, shadow, { backgroundColor: on ? C.purple : '#fff', borderColor: on ? C.purple : '#EFE9FB' }]}>
              <TabIcon cat={c2} color={on ? '#fff' : C.navy} />
              <Txt f={F.x} s={15} c={on ? '#fff' : C.navy}>{FIN_ITEM_CATEGORY_LABELS[c2]}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* grid */}
      <View style={styles.grid}>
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
                styles.item, shadow,
                {
                  backgroundColor: equipped ? '#F3FBF8' : '#fff',
                  borderColor: equipped ? C.green : '#fff',
                  borderWidth: equipped ? 3 : 2,
                  opacity: locked && !canAfford ? 0.55 : pressed ? 0.8 : 1,
                },
              ]}>
              {isScene ? (
                <LinearGradient colors={item.bg ?? previewColors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.tile}>
                  <Character kind="fin" size={sceneFin} action="idle" still />
                </LinearGradient>
              ) : (
                <View style={[styles.tile, { backgroundColor: '#F3F6FB' }]}>
                  <Character kind="fin" size={gridFin} action="idle" still outfit={outfitForItem(item)} />
                </View>
              )}

              {equipped ? (
                <View style={[styles.corner, { backgroundColor: C.green }]}>
                  <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12l5 5L20 7" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
                </View>
              ) : locked ? (
                <View style={[styles.corner, { backgroundColor: '#EDEBF5' }]}>
                  <Svg width={13} height={13} viewBox="0 0 24 24"><Path d="M6 11V8a6 6 0 0 1 12 0v3" fill="none" stroke="#9A8FC0" strokeWidth={2.4} /><Path d="M5 11h14v9H5z" fill="none" stroke="#9A8FC0" strokeWidth={2.4} strokeLinejoin="round" /></Svg>
                </View>
              ) : null}

              <Txt f={F.x} s={15} numberOfLines={1} style={{ textAlign: 'center' }}>{item.name}</Txt>

              {equipped ? (
                <View style={[styles.pill, { backgroundColor: C.green }]}><Txt f={F.x} s={13} c="#fff">Wearing</Txt></View>
              ) : owned ? (
                <View style={[styles.pill, { backgroundColor: C.track }]}><Txt f={F.x} s={13} c={C.sub}>Wear</Txt></View>
              ) : (
                <View style={[styles.pill, { flexDirection: 'row', gap: 4, backgroundColor: canAfford ? '#FFF4D6' : C.track }]}>
                  <Svg width={12} height={12} viewBox="0 0 24 24"><Path d="M12 2l2.9 6.3L22 9.2l-5 4.9 1.2 7L12 17.8 5.8 21l1.2-7-5-4.9 7.1-.9z" fill={canAfford ? '#E8930E' : C.sub} /></Svg>
                  <Txt f={F.x} s={13} c={canAfford ? '#B8860B' : C.sub}>{item.cost}</Txt>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.hint, shadow]}>
        <Svg width={34} height={34} viewBox="0 0 24 24"><Path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM9 21h6v-1H9z" fill={C.gold} /></Svg>
        <Txt f={F.x} s={16} style={{ flex: 1 }}>Collect more stars to unlock more awesome outfits!</Txt>
        <Svg width={30} height={30} viewBox="0 0 24 24"><Path d="M12 2l2.9 6.3L22 9.2l-5 4.9 1.2 7L12 17.8 5.8 21l1.2-7-5-4.9 7.1-.9z" fill={C.gold} /></Svg>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[styles.blob, { width: 520, height: 520, backgroundColor: C.lav, opacity: 0.5, left: -160, top: -180 }]} />
      <View style={[styles.blob, { width: 480, height: 480, backgroundColor: C.mint, opacity: 0.5, right: -150, top: -150 }]} />
      <View style={[styles.blob, { width: 520, height: 520, backgroundColor: C.pink, opacity: 0.45, left: -160, bottom: -180 }]} />
      <View style={[styles.blob, { width: 480, height: 480, backgroundColor: C.paleblue, opacity: 0.5, right: -150, bottom: -160 }]} />

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: wide ? 32 : 18, paddingTop: 8, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
          {/* header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <View style={{ flex: 1 }}>
              <Txt f={F.black} s={wide ? 40 : 30}>Fin&apos;s Closet</Txt>
              <Txt f={F.b} s={wide ? 16 : 13} c={C.sub} style={{ marginTop: 4 }}>Dress up Fin for your next adventure!</Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, ...shadow }}>
              <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 2l2.9 6.3L22 9.2l-5 4.9 1.2 7L12 17.8 5.8 21l1.2-7-5-4.9 7.1-.9z" fill={C.gold} /></Svg>
              <Txt f={F.black} s={wide ? 24 : 20}>{availableStars}</Txt>
            </View>
          </View>

          {wide ? (
            <View style={{ flexDirection: 'row', gap: 24 }}>
              <View style={{ width: '38%' }}>{Preview}{Collection}</View>
              {Right}
            </View>
          ) : (
            <>{Preview}{Collection}<View style={{ height: 16 }} />{Right}</>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999 },
  preview: { borderRadius: 30, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, overflow: 'hidden' },
  platform: { position: 'absolute', bottom: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.45)' },
  undress: { position: 'absolute', bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.88)', borderWidth: 2, borderColor: '#fff', paddingHorizontal: 20, paddingVertical: 11, borderRadius: 999 },
  coll: { marginTop: 18, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 2, borderColor: '#fff', borderRadius: 26, padding: 18 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 999, borderWidth: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 18, justifyContent: 'space-between' },
  item: { width: '31%', alignItems: 'center', gap: 9, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 24 },
  tile: { width: '100%', aspectRatio: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  corner: { position: 'absolute', top: 10, right: 10, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  pill: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginTop: 2 },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 20, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 2, borderColor: '#fff', borderRadius: 24, padding: 18 },
});
