// The game list, in order (only some are playable so far). Each shows Fin in that game's outfit, its badge and
// how speech drives it. Premium games follow in their own section with a lock. Tap one to see
// Fin's outfit up close.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useEffect, useRef } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Bouncy, Glass, GlassBackground } from '@/components/app/glass';
import { GameBadge } from '@/components/app/game-badge';
import { CircleButton, Icon, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { isPlayable } from '@/components/games/registry';
import { useAppTheme } from '@/constants/app-theme';
import { GameInfo, GAMES, PREMIUM_GAMES } from '@/constants/games';
import { useProgress } from '@/contexts/progress-context';

// Deterministic puzzle of the day — same for everyone on a given date, changes daily.
const PLAYABLE_GAMES = GAMES.filter((g) => isPlayable(g.id));
const dailyGame = () => PLAYABLE_GAMES[Math.floor(Date.now() / 86400000) % PLAYABLE_GAMES.length];

type ListRow = { kind: 'cards'; key: string; games: GameInfo[] } | { kind: 'premium'; key: string };

const PAD = 40;
const GAP = 18;

export default function GamesScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const list = useRef<FlatList<ListRow>>(null);
  const { width } = useWindowDimensions();
  const columns = width > 1200 ? 4 : 3;
  const inner = Math.min(width, 1180) - PAD * 2;
  const cardW = (inner - GAP * (columns - 1)) / columns;
  // Rows of cards, with a "Premium" heading row between the free and premium games.
  const rows: ListRow[] = [];
  const chunk = (list: GameInfo[], prefix: string) => {
    for (let i = 0; i < list.length; i += columns)
      rows.push({ kind: 'cards', key: `${prefix}${i}`, games: list.slice(i, i + columns) });
  };
  chunk(GAMES, 'g');
  if (PREMIUM_GAMES.length) {
    rows.push({ kind: 'premium', key: 'premium' });
    chunk(PREMIUM_GAMES, 'p');
  }
  const premiumRow = rows.findIndex((r) => r.kind === 'premium');

  // /games?section=premium jumps straight to the premium games.
  useEffect(() => {
    if (section !== 'premium' || premiumRow < 0) return;
    const id = setTimeout(() => list.current?.scrollToIndex({ index: premiumRow, animated: true }), 400);
    return () => clearTimeout(id);
  }, [section, premiumRow]);

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top']}>
        <FlatList
          ref={list}
          key={columns}
          onScrollToIndexFailed={(info) =>
            list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true })
          }
          data={rows}
          keyExtractor={(r) => r.key}
          initialNumToRender={4}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.header}>
              {router.canGoBack() ? (
                <View style={{ marginBottom: 12 }}>
                  <CircleButton icon="back" label="Back" onPress={() => router.back()} />
                </View>
              ) : null}
              <T size={44} weight="title">
                Games
              </T>
              <T size={17} color={t.subtext}>
                {GAMES.length} voice games — the green PLAY ones are ready now. Win a game to earn its badge!
              </T>
              <DailyBanner onPlay={(id) => router.push(`/game-setup/${id}`)} />
            </View>
          }
          renderItem={({ item }) =>
            item.kind === 'premium' ? (
              <PremiumHeading />
            ) : (
              <View style={{ flexDirection: 'row', gap: GAP }}>
                {item.games.map((g) => (
                  <GameCard key={g.id} game={g} width={cardW} onPress={() => router.push(`/games/${g.id}`)} />
                ))}
              </View>
            )
          }
        />
      </SafeAreaView>
    </View>
  );
}

function DailyBanner({ onPlay }: { onPlay: (id: string) => void }) {
  const t = useAppTheme();
  const { streakDays } = useProgress();
  const daily = dailyGame();
  if (!daily) return null;
  const c2 = daily.badge.colors[1];
  return (
    <Bouncy onPress={() => onPlay(daily.id)} accessibilityLabel={`Today's puzzle: ${daily.name}`} style={{ marginTop: 16 }}>
      <View style={[styles.daily, { backgroundColor: `${c2}18`, borderColor: c2 }]}>
        <GameBadge badge={daily.badge} id={`${daily.id}-daily`} size={60} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.dailyTop}>
            <T size={12} weight="heavy" color={c2}>
              ⭐ TODAY&apos;S PUZZLE
            </T>
            <View style={styles.streak}>
              <Icon name="flame" size={15} color="#F97316" fill />
              <T size={13} weight="heavy" color="#C2410C">
                {streakDays} day{streakDays === 1 ? '' : 's'}
              </T>
            </View>
          </View>
          <T size={21} weight="title" numberOfLines={1}>
            {daily.name}
          </T>
          <T size={13} color={t.subtext} numberOfLines={1}>
            {daily.how}
          </T>
        </View>
        <View style={styles.dailyPlay}>
          <T size={15} weight="heavy" color="#FFFFFF">
            PLAY
          </T>
        </View>
      </View>
    </Bouncy>
  );
}

function PremiumHeading() {
  const t = useAppTheme();
  return (
    <View style={styles.premiumHead}>
      <View style={styles.lockBig}>
        <Icon name="lock" size={26} color="#FFFFFF" strokeWidth={2.6} />
      </View>
      <View style={{ flex: 1 }}>
        <T size={32} weight="title">
          Premium
        </T>
        <T size={16} color={t.subtext}>
          {PREMIUM_GAMES.length} big arctic adventures — tap PLAY to start one!
        </T>
      </View>
    </View>
  );
}

const GameCard = memo(function GameCard({
  game,
  width,
  onPress,
}: {
  game: GameInfo;
  width: number;
  onPress: () => void;
}) {
  const t = useAppTheme();
  // Premium games stay locked until they're built.
  const locked = !!game.premium && !isPlayable(game.id);
  return (
    <Bouncy onPress={onPress} accessibilityLabel={`${game.n}. ${game.name}`} style={{ width }}>
      <Glass style={styles.card} tint={game.badge.colors}>
        <View style={styles.cardTop}>
          {game.premium ? (
            <View style={styles.premiumPill}>
              <Icon name={locked ? 'lock' : 'star'} size={14} color="#7A4B00" strokeWidth={2.8} />
              <T size={13} weight="heavy" color="#7A4B00">
                PREMIUM
              </T>
            </View>
          ) : (
            <View style={[styles.num, { backgroundColor: game.badge.colors[1] }]}>
              <T size={16} weight="fun" color="#FFFFFF">
                {game.n}
              </T>
            </View>
          )}
          <View>
            <GameBadge badge={game.badge} id={game.id} size={64} />
            {locked ? (
              <View style={styles.lockSmall}>
                <Icon name="lock" size={14} color="#FFFFFF" strokeWidth={2.8} />
              </View>
            ) : null}
          </View>
        </View>
        <View style={[styles.fin, locked && { opacity: 0.55 }]}>
          <Character kind="fin" size={190} still outfit={game.outfit} />
          {locked ? (
            <View style={styles.lockCenter}>
              <Icon name="lock" size={34} color="#FFFFFF" strokeWidth={2.6} />
            </View>
          ) : null}
        </View>
        <View style={styles.nameRow}>
          <T size={21} weight="title" numberOfLines={1} style={{ flexShrink: 1 }}>
            {game.name}
          </T>
          {isPlayable(game.id) ? (
            <View style={styles.playPill}>
              <T size={13} weight="heavy" color="#FFFFFF">
                PLAY
              </T>
            </View>
          ) : null}
        </View>
        <T size={14} color={t.subtext} numberOfLines={2}>
          {game.how}
        </T>
      </Glass>
    </Bouncy>
  );
});

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: PAD, paddingBottom: 170, gap: GAP },
  header: { paddingTop: 16, paddingBottom: 10, gap: 4 },
  daily: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, borderWidth: 2, padding: 14 },
  dailyTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dailyPlay: { backgroundColor: '#16A34A', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10 },
  card: { padding: 16, gap: 4, minHeight: 330 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  num: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fin: { alignItems: 'center', justifyContent: 'center', marginTop: -30, marginBottom: -8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playPill: { backgroundColor: '#16A34A', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3 },
  premiumHead: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingTop: 30, paddingBottom: 6 },
  lockBig: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F2B705',
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FDE68A',
    borderRadius: 14,
    paddingHorizontal: 10,
    height: 30,
  },
  lockSmall: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1F2433',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockCenter: {
    position: 'absolute',
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(31,36,51,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
