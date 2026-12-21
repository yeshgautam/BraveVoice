import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LiquidDock } from '@/components/app/liquid-dock';
import { IconName } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { SHOW_GAMES } from '@/constants/features';

export const unstable_settings = { initialRouteName: 'home' };

// The dock — same tabs as the original app, now identical for Little Voices and Big Voices.
const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'home', title: 'Home', icon: 'home' },
  { name: 'practice', title: 'Practice', icon: 'mic' },
  { name: 'assign', title: 'Assign', icon: 'clipboard' },
  { name: 'favorites', title: 'Favorites', icon: 'heart' },
  { name: 'library', title: 'Library', icon: 'book' },
  { name: 'games', title: 'Games', icon: 'games' },
  { name: 'progress', title: 'Progress', icon: 'chart' },
  { name: 'rewards', title: 'Rewards', icon: 'trophy' },
  { name: 'closet', title: 'Closet', icon: 'shirt' },
  { name: 'profile', title: 'Profile', icon: 'person' },
];

/** Tabs whose code stays in place but aren't shown in the dock. */
// Library is reached from Home (under Practice), not the dock.
const HIDDEN = new Set(SHOW_GAMES ? ['library'] : ['games', 'library']);

const ICONS = Object.fromEntries(TABS.map((tab) => [tab.name, tab.icon])) as Record<string, IconName>;

export default function TabsLayout() {
  const t = useAppTheme();
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <LiquidDock {...props} icons={ICONS} hidden={HIDDEN} />}>
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
        ))}
      </Tabs>
    </>
  );
}
