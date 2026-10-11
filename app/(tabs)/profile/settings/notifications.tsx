import { StyleSheet, View } from 'react-native';

import { Card, Icon, IconTile, Row, Screen, Section, T, Toggle } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { AppSettings, useSettings } from '@/contexts/settings-context';

type NotifKey = keyof AppSettings['notifications'];

export default function NotificationsScreen() {
  const t = useAppTheme();
  const { settings, update } = useSettings();
  const n = settings.notifications;
  const set = (key: NotifKey) => (value: boolean) =>
    update((s) => ({ ...s, notifications: { ...s.notifications, [key]: value } }));

  const toggleRow = (
    key: NotifKey,
    icon: Parameters<typeof Row>[0]['icon'],
    title: string,
    subtitle: string,
    divider = false,
    disabled = false
  ) => (
    <View style={disabled && { opacity: 0.4 }} pointerEvents={disabled ? 'none' : 'auto'}>
      <Row
        divider={divider}
        icon={icon}
        title={title}
        subtitle={subtitle}
        right={<Toggle value={n[key]} onChange={set(key)} label={title} />}
      />
    </View>
  );

  return (
    <Screen title="Notifications" subtitle="Choose what's worth a buzz." back showPending>
      <Card padded style={{ marginBottom: 24, gap: 12, backgroundColor: t.raised }}>
        <View style={styles.previewHead}>
          <IconTile icon="bell" size={36} />
          <T size={15} weight="heavy" style={{ flex: 1 }}>
            Fin
          </T>
          <T size={12} color={t.subtext}>
            now
          </T>
        </View>
        <T size={15} color={n.push ? t.text : t.subtext}>
          {n.push ? 'Time for a quick practice — your streak is waiting!' : 'Notifications are off'}
        </T>
        <View style={styles.previewChips}>
          <PreviewChip icon="music" label={n.soundEffects ? 'Chime' : 'Silent'} />
          <PreviewChip icon="vibrate" label={n.haptics ? 'Buzz' : 'No buzz'} />
        </View>
      </Card>

      <Card style={{ marginBottom: 24 }}>
        <Row
          icon="bell"
          title="Push notifications"
          subtitle={n.push ? 'On for this iPad' : 'Off'}
          right={<Toggle value={n.push} onChange={set('push')} label="Push notifications" />}
        />
      </Card>

      <Section color="orange" label="Notify me about">
        <Card>
          {toggleRow(
            'practiceReminders',
            'calendar',
            'Practice reminders',
            "A nudge when it's practice time",
            false,
            !n.push
          )}
          {toggleRow('streakAlerts', 'flame', 'Streak alerts', 'Before your streak runs out', true, !n.push)}
          {toggleRow('newGames', 'gift', 'New games', 'When Fin adds something new', true, !n.push)}
        </Card>
      </Section>

      <Section color="purple" label="Sound & vibration">
        <Card>
          {toggleRow('finVoice', 'volume', "Fin's voice", 'Fin talks to you out loud')}
          {toggleRow('soundEffects', 'music', 'Sound effects', 'Chimes and cheers in games', true)}
          {toggleRow('haptics', 'vibrate', 'Haptics', 'Little buzzes when you tap', true)}
        </Card>
      </Section>
    </Screen>
  );
}

function PreviewChip({ icon, label }: { icon: 'music' | 'vibrate'; label: string }) {
  const t = useAppTheme();
  return (
    <View style={[styles.chip, { borderColor: t.border, backgroundColor: t.card }]}>
      <Icon name={icon} size={14} color={t.subtext} />
      <T size={12.5} weight="bold" color={t.subtext}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  previewHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewChips: { flexDirection: 'row', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
