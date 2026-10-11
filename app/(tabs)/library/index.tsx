// Library — the 5 speaking strategies. Tap one to learn it, pick a letter A–Z and where it sits in
// the word, and heart that combo to add it to Favorites.

import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Card, Icon, IconTile, Screen, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { useAppTheme } from '@/constants/app-theme';
import { STRATEGIES } from '@/constants/strategies';
import { useFavorites } from '@/contexts/favorites-context';

export default function LibraryScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { countFor } = useFavorites();

  return (
    <Screen title="Library" subtitle="Pick a strategy, then any letter from A to Z to practice." back>
      <View style={{ gap: 16 }}>
        {STRATEGIES.map((s, i) => {
          const count = countFor(s.key);
          const fav = count > 0;
          return (
            <Animated.View
              key={s.key}
              entering={FadeInDown.delay(i * 60)
                .springify()
                .damping(14)}>
              <Bouncy onPress={() => router.push(`/library/${s.key}`)} accessibilityLabel={s.name}>
                <Card style={styles.row} tint={s.color}>
                  <IconTile icon={s.icon} color={s.color} size={64} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T size={26} weight="title">
                      {s.name}
                    </T>
                    <T size={16} color={t.subtext} numberOfLines={2}>
                      {s.tagline}
                    </T>
                    {fav ? (
                      <T size={14} weight="heavy" color={t.accent}>
                        {count} {count === 1 ? 'favorite' : 'favorites'}
                      </T>
                    ) : null}
                  </View>
                  <View style={styles.fin}>
                    <Character kind="fin" size={110} action={s.action} />
                  </View>
                  <Icon name="heart" fill={fav} size={30} color={fav ? '#EC4899' : t.label} strokeWidth={2.4} />
                  <Icon name="chevron" size={24} color={t.label} strokeWidth={2.6} />
                </Card>
              </Bouncy>
            </Animated.View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 22, minHeight: 128 },
  fin: { width: 110, height: 110, marginVertical: -6 },
});
