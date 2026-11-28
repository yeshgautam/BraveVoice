import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, IconTile, Row, Screen, Section, T, Toggle } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { AppSettings, useSettings } from '@/contexts/settings-context';
import { ensureNotifPermission, setDailyReminder } from '@/lib/notifications';

type NotifKey = keyof AppSettings['notifications'];

export default function NotificationsScreen() {
  const t = useAppTheme();
  const { settings, update } = useSettings();
  const n = settings.notifications;
  const set = (key: NotifKey) => (value: boolean) =>
    update((s) => ({ ...s, notifications: { ...s.notifications, [key]: value } }));

  // The only real notification: a daily local practice reminder. Keep the OS schedule in sync.
  const reminderOn = n.push && n.practiceReminders;
  useEffect(() => {
    setDailyReminder(reminderOn);
  }, [reminderOn]);

  const onPush = (value: boolean) => {
    if (value) void ensureNotifPermission();
    set('push')(value);
  };

  return (
    <Screen title="Notifications" subtitle="Choose what's worth a buzz." back showPending>
      <Card padded style={{ marginBottom: 24, gap: 12, backgroundColor: t.raised }}>
        <View style={styles.previewHead}>
          <IconTile icon="bell" size={36} />
          <T size={15} weight="heavy" style={{ flex: 1 }}>
            Fin
          </T>
          <T size={12} color={t.subtext}>
            6:00 PM
          </T>
        </View>
        <T size={15} color={reminderOn ? t.text : t.subtext}>
          {reminderOn ? 'Time to practice! 🎤 Fin is waiting.' : 'Reminders are off'}
        </T>
      </Card>

      <Card style={{ marginBottom: 24 }}>
        <Row
          icon="bell"
          title="Allow notifications"
          subtitle={n.push ? 'On for this iPad' : 'Off'}
          right={<Toggle value={n.push} onChange={onPush} label="Allow notifications" />}
        />
      </Card>

      <Section color="orange" label="Reminders">
        <Card>
          <View style={!n.push && { opacity: 0.4 }} pointerEvents={n.push ? 'auto' : 'none'}>
            <Row
              icon="calendar"
              title="Daily practice reminder"
              subtitle="A gentle nudge at 6:00 PM each day"
              right={<Toggle value={n.practiceReminders} onChange={set('practiceReminders')} label="Daily practice reminder" />}
            />
          </View>
        </Card>
      </Section>

      <Section color="purple" label="Sound">
        <Card>
          <Row
            icon="volume"
            title="Fin's voice"
            subtitle="Fin talks to you out loud"
            right={<Toggle value={n.finVoice} onChange={set('finVoice')} label="Fin's voice" />}
          />
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  previewHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
