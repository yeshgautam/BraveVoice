// Parent app — the same Liquid Dock as the kids' app, with the grown-up tabs.

import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LiquidDock } from '@/components/app/liquid-dock';
import { IconName } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'progress', title: 'Progress', icon: 'chart' },
  { name: 'therapist', title: 'Therapist', icon: 'stethoscope' },
  { name: 'settings', title: 'Settings', icon: 'gear' },
];
const ICONS = Object.fromEntries(TABS.map((tab) => [tab.name, tab.icon])) as Record<string, IconName>;

export default function ParentTabsLayout() {
  const t = useAppTheme();
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <LiquidDock {...props} icons={ICONS} />}>
        {TABS.map((tab) => (
          <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
        ))}
      </Tabs>
    </>
  );
}
