// Favorites tab — strategy + letter + word-position combos the child hearted in the Library
// (e.g. Easy Onset · S · Middle). Tap one to reopen it; the empty state points to the Library.

import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { OptionsMenu } from '@/components/app/options-menu';
import { Card, Icon, IconTile, Screen, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { letterTee } from '@/components/characters/outfits';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import { STRATEGY_BY_KEY, WORD_POSITIONS, wordsFor } from '@/constants/strategies';
import { useFavorites } from '@/contexts/favorites-context';

export default function FavoritesScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { favorites, toggle } = useFavorites();

  return (
    <Screen title="Favorites" subtitle="The strategies you love most, ready to practice.">
      {favorites.length === 0 ? (
        <Card padded style={styles.empty}>
          <Character kind="fin" size={220} routine={['thinking', 'shrug', 'lookAt', 'encourage']} />
          <T size={28} weight="title" style={{ textAlign: 'center' }}>
            No favorites yet!
          </T>
          <T size={18} color={t.subtext} style={{ textAlign: 'center' }}>
            Open the Library, pick a strategy and a letter, then tap the heart.
          </T>
          <Bouncy onPress={() => router.push('/library')} accessibilityLabel="Open the Library">
            <View style={[styles.cta, { backgroundColor: t.accent }]}>
              <Icon name="book" size={24} color="#FFFFFF" strokeWidth={2.4} />
              <T size={20} weight="title" color="#FFFFFF">
                Open the Library
              </T>
            </View>
          </Bouncy>
        </Card>
      ) : (
        <View style={styles.grid}>
          {favorites.map((f, i) => {
            const s = STRATEGY_BY_KEY[f.key];
            const pos = WORD_POSITIONS.find((p) => p.key === f.position);
            return (
              <Animated.View
                key={f.key}
                entering={FadeInDown.delay(i * 60)
                  .springify()
                  .damping(14)}
                style={styles.cell}>
                <Bouncy
                  onPress={() =>
                    router.push({
                      pathname: '/library/[key]',
                      params: { key: s.key, letter: f.letter, position: f.position },
                    })
                  }
                  accessibilityLabel={`${s.name}, letter ${f.letter}`}>
                  <Card style={styles.card} tint={s.color}>
                    <View style={styles.cardTop}>
                      <IconTile icon={s.icon} color={s.color} size={56} />
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Bouncy
                          waitForFlip={false}
                          onPress={() => toggle(f)}
                          accessibilityLabel={`Remove ${s.name} from favorites`}>
                          <View style={styles.heart}>
                            <Icon name="heart" fill size={30} color="#EC4899" strokeWidth={2.4} />
                          </View>
                        </Bouncy>
                        <OptionsMenu
                          label={`${s.name} options`}
                          options={[
                            {
                              label: 'Practice this',
                              icon: 'mic',
                              onPress: () =>
                                router.push({
                                  pathname: '/library/[key]',
                                  params: { key: s.key, letter: f.letter, position: f.position },
                                }),
                            },
                            { label: 'Remove from favorites', icon: 'heart', destructive: true, onPress: () => toggle(f) },
                          ]}
                        />
                      </View>
                    </View>
                    <View style={styles.cardMid}>
                      <Character
                        kind="fin"
                        size={250}
                        action={s.action}
                        outfit={letterTee(f.letter, s.name, CANDY[s.color][1])}
                      />
                    </View>
                    <T size={26} weight="title">
                      {s.name}
                    </T>
                    <View style={[styles.badge, { backgroundColor: CANDY[s.color][1] }]}>
                      <T size={14} weight="heavy" color="#FFFFFF">
                        {pos?.label.toUpperCase()} OF WORD
                      </T>
                    </View>
                    <T size={15} color={t.subtext} numberOfLines={1}>
                      {wordsFor(f.letter, f.position).slice(0, 3).join(' · ')}
                    </T>
                  </Card>
                </Bouncy>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 14, paddingVertical: 36 },
  cta: {
    minHeight: 68,
    borderRadius: 34,
    paddingHorizontal: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  cell: { width: '31.5%' },
  card: { padding: 20, gap: 10, minHeight: 330 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heart: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  cardMid: { alignItems: 'center', marginVertical: -18 },
  badge: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 },
});
