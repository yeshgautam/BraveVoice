// One game: Fin wearing its outfit and doing his moves, the badge you'll earn, and
// how speech drives the game.

import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { GameBadge } from '@/components/app/game-badge';
import { Bouncy, Glass } from '@/components/app/glass';
import { isPlayable } from '@/components/games/registry';
import { Icon, Screen, T } from '@/components/app/ui';
import { Character, PLAYFUL_ROUTINE } from '@/components/characters/character';
import { useAppTheme } from '@/constants/app-theme';
import { GAME_BY_ID, GAMES } from '@/constants/games';

export default function GameDetailScreen() {
  const t = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = GAME_BY_ID[id];
  const router = useRouter();
  const playable = !!game && isPlayable(game.id);
  // Premium games stay locked until they're built.
  const locked = !!game?.premium && !playable;

  if (!game) {
    return (
      <Screen title="Not found" back>
        <T size={18}>That game isn&apos;t on the list.</T>
      </Screen>
    );
  }

  return (
    <Screen
      title={game.name}
      subtitle={
        locked
          ? 'Premium game · locked'
          : game.premium
            ? 'Premium adventure · ready to play!'
            : `Game ${game.n} of ${GAMES.length} · ${playable ? 'ready to play!' : 'coming soon'}`
      }
      back>
      {locked ? (
        <View style={styles.lockBanner}>
          <View style={styles.lockIcon}>
            <Icon name="lock" size={26} color="#FFFFFF" strokeWidth={2.6} />
          </View>
          <View style={{ flex: 1 }}>
            <T size={22} weight="title" color="#7A4B00">
              This is a Premium game
            </T>
            <T size={16} color="#8A5A00">
              Ask a grown-up to unlock it. Here&apos;s a sneak peek at Fin&apos;s outfit and the badge!
            </T>
          </View>
        </View>
      ) : null}
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Glass style={styles.hero} tint={game.badge.colors}>
          <Character kind="fin" size={380} routine={PLAYFUL_ROUTINE} outfit={game.outfit} />
          <View style={styles.side}>
            <View>
              <GameBadge badge={game.badge} id={`${game.id}-big`} size={190} name={game.name} />
              {locked ? (
                <View style={styles.badgeLock}>
                  <Icon name="lock" size={22} color="#FFFFFF" strokeWidth={2.8} />
                </View>
              ) : null}
            </View>
            <T size={15} weight="heavy" color={game.badge.colors[1]}>
              {game.name.toUpperCase()} BADGE
            </T>
            {playable ? (
              <Bouncy onPress={() => router.push(`/play/${game.id}`)} accessibilityLabel={`Play ${game.name}`}>
                <View style={styles.play}>
                  <Icon name="games" size={30} color="#FFFFFF" strokeWidth={2.6} />
                  <T size={28} weight="title" color="#FFFFFF">
                    Play
                  </T>
                </View>
              </Bouncy>
            ) : null}
            <View style={[styles.how, { backgroundColor: t.raised }]}>
              <T size={15} weight="heavy" color={t.subtext}>
                HOW YOU PLAY
              </T>
              <T size={22} weight="bold">
                {game.how}
              </T>
            </View>
          </View>
        </Glass>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', padding: 24, gap: 12 },
  side: { flex: 1, alignItems: 'center', gap: 12 },
  lockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#FEF3C7',
    borderColor: '#F2B705',
    borderWidth: 2,
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
  },
  lockIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F2B705',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeLock: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1F2433',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    minHeight: 80,
    minWidth: 240,
    borderRadius: 40,
    backgroundColor: '#1A6FA8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderBottomWidth: 6,
    borderBottomColor: '#155C8C',
  },
  how: { alignSelf: 'stretch', borderRadius: 22, padding: 20, gap: 6, marginTop: 8 },
});
