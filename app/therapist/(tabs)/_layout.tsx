// Therapist app — the same Liquid Dock as the kids' app, with the clinician tabs.

import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { LiquidDock } from '@/components/app/liquid-dock';
import { IconName } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Students', icon: 'users' },
  { name: 'assign', title: 'Assign', icon: 'pencil' },
  { name: 'reports', title: 'Reports', icon: 'chart' },
  { name: 'settings', title: 'Settings', icon: 'gear' },
];
const ICONS = Object.fromEntries(TABS.map((tab) => [tab.name, tab.icon])) as Record<string, IconName>;

export default function TherapistTabsLayout() {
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
