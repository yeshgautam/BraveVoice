import { Card, Row, Screen, Section, Toggle } from '@/components/app/ui';
import { AppSettings, useSettings } from '@/contexts/settings-context';

type NotifKey = keyof AppSettings['notifications'];

export default function NotificationsScreen() {
  const { settings, update } = useSettings();
  const n = settings.notifications;
  const set = (key: NotifKey) => (value: boolean) =>
    update((s) => ({ ...s, notifications: { ...s.notifications, [key]: value } }));

  return (
    <Screen title="Sound & voice" subtitle="How Fin talks to you." back showPending>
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
