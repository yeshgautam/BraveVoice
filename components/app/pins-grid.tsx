// The pins collection: a colorful grid of every achievement badge. Each pin sits on a background
// tile tinted by how rare it is (common → mythic). Tapping a pin opens a detail card that explains
// how to earn it and shows live progress. Shared by the Pins tab and the full Pins screen.

import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Icon, T } from '@/components/app/ui';
import { PinBadge } from '@/components/app/pin-badge';
import { useProgress, xpToStars } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { getPins, PinRarity, PinView } from '@/content/pins';

type RarityStyle = { colors: readonly string[]; label: string; ring: string };
const RARITY: Record<PinRarity, RarityStyle> = {
  common: { colors: ['#E6ECF5', '#C8D5E8'], label: 'Common', ring: '#B4C3DB' },
  rare: { colors: ['#C3E4FF', '#7FB4F2'], label: 'Rare', ring: '#67A3E8' },
  epic: { colors: ['#EAD6FF', '#B98BF0'], label: 'Epic', ring: '#A871EC' },
  legendary: { colors: ['#FFE6A0', '#FFB23D'], label: 'Legendary', ring: '#F5A623' },
  mythic: { colors: ['#FFC9E7', '#C3B0FF', '#9CE3FF'], label: 'Mythic', ring: '#C77DEA' },
};

const shadow = { shadowColor: '#4B4182', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 };

function usePins() {
  const { totalXP, streakDays, dailyXP, strategyAttempts, gameStats } = useProgress();
  const { masteryByStrategy } = useRewardsState();
  const stars = xpToStars(totalXP);
  return getPins({
    totalXP,
    streakDays,
    stars,
    gamesPlayed: Object.values(gameStats).reduce((n, g) => n + g.plays, 0),
    masteryByStrategy,
    attemptsTotal: Object.values(strategyAttempts).reduce((n, v) => n + v, 0),
    distinctGames: Object.keys(gameStats).length,
    perfectGames: Object.values(gameStats).filter((g) => g.bestStars >= 3).length,
    daysPracticed: dailyXP.length,
  });
}

function Tile({ pin, size, badge }: { pin: PinView; size: number; badge: number }) {
  const r = RARITY[pin.rarity];
  return (
    <LinearGradient
      colors={r.colors as [string, string, ...string[]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        { width: size, height: size, borderRadius: size * 0.26, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFFFFF' },
        shadow,
        !pin.earned && { opacity: 0.9 },
      ]}>
      <PinBadge pin={pin} size={badge} showLabel={false} />
    </LinearGradient>
  );
}

export function PinsGrid() {
  const pins = usePins();
  const [selected, setSelected] = useState<PinView | null>(null);
  const { width } = useWindowDimensions();
  const [gridW, setGridW] = useState(0);

  const earned = pins.filter((p) => p.earned).length;
  const cols = width >= 1024 ? 6 : width >= 760 ? 5 : width >= 480 ? 4 : 3;
  const gap = 14;
  const tile = gridW > 0 ? (gridW - gap * (cols - 1)) / cols : 0;

  return (
    <View>
      {/* Earned count */}
      <View style={styles.countRow}>
        <View style={styles.countPill}>
          <Icon name="trophy" size={18} color="#F5A623" fill strokeWidth={1.6} />
          <T size={15} weight="heavy" color="#7143D5">
            {earned} / {pins.length} earned
          </T>
        </View>
      </View>

      <View style={[styles.grid, { gap }]} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
        {tile > 0 &&
          pins.map((p) => (
            <Pressable key={p.key} onPress={() => setSelected(p)} style={({ pressed }) => [{ width: tile, alignItems: 'center', opacity: pressed ? 0.85 : 1 }]}>
              <Tile pin={p} size={tile} badge={Math.round(tile * 0.92)} />
              <T size={12} weight="bold" numberOfLines={2} color={p.earned ? '#24234E' : '#8A88A3'} style={{ textAlign: 'center', marginTop: 6, minHeight: 32 }}>
                {p.label}
              </T>
            </Pressable>
          ))}
      </View>

      <PinDetail pin={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

function PinDetail({ pin, onClose }: { pin: PinView | null; onClose: () => void }) {
  if (!pin) return null;
  const r = RARITY[pin.rarity];
  const pct = pin.progress ? Math.round((pin.progress.current / pin.progress.target) * 100) : pin.earned ? 100 : 0;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Close">
            <Icon name="close" size={20} color="#8A88A3" strokeWidth={3} />
          </Pressable>

          <View style={{ alignItems: 'center', gap: 14 }}>
            <Tile pin={pin} size={150} badge={140} />
            <View style={{ alignItems: 'center', gap: 6 }}>
              <T size={24} weight="title" color="#24234E">
                {pin.label}
              </T>
              <View style={[styles.rarityChip, { backgroundColor: r.ring }]}>
                <T size={12} weight="heavy" color="#FFFFFF">
                  {r.label.toUpperCase()}
                </T>
              </View>
            </View>

            {pin.earned ? (
              <View style={[styles.statusPill, { backgroundColor: '#E4F7EC' }]}>
                <Icon name="check" size={16} color="#1FA463" strokeWidth={3} />
                <T size={15} weight="heavy" color="#1FA463">
                  Earned!
                </T>
              </View>
            ) : null}

            <T size={15} weight="bold" color="#5A5876" style={{ textAlign: 'center', paddingHorizontal: 8 }}>
              {pin.earned ? 'You unlocked this pin — nice work!' : pin.hint}
            </T>

            {pin.progress && !pin.earned ? (
              <View style={{ width: '100%', gap: 8, marginTop: 2 }}>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.max(4, pct)}%`, backgroundColor: r.ring }]} />
                </View>
                <T size={14} weight="heavy" color="#7143D5" style={{ textAlign: 'center' }}>
                  {pin.progress.current} / {pin.progress.target}
                </T>
              </View>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  countRow: { alignItems: 'flex-start', marginBottom: 14 },
  countPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, ...shadow },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  backdrop: { flex: 1, backgroundColor: 'rgba(36,35,78,0.45)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  sheet: { width: '100%', maxWidth: 420, backgroundColor: '#FFFFFF', borderRadius: 30, padding: 26, paddingTop: 34 },
  close: { position: 'absolute', top: 16, right: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1EFF8', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  rarityChip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  track: { height: 14, borderRadius: 999, backgroundColor: '#ECE9F6', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999 },
});
