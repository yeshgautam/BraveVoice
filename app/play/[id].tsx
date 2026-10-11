// Full-screen game (outside the tabs, so no dock while playing).

import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { T } from '@/components/app/ui';
import { PLAYABLE } from '@/components/games/registry';
import { GAME_BY_ID } from '@/constants/games';

export default function PlayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = GAME_BY_ID[id];
  const Game = PLAYABLE[id];
  return (
    <>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      {game && Game && !game.premium ? (
        <Game game={game} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <T size={20}>This game isn&apos;t ready yet.</T>
        </View>
      )}
    </>
  );
}
