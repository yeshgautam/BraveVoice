// Local (on-device) practice reminders. No server, no push — just a daily local notification the
// child/parent can turn on. Keeps BraveVoice's "nothing leaves the device" promise intact.

import * as Notifications from 'expo-notifications';

const DAILY_ID = 'bravevoice-daily-practice';

// Show reminders while the app is foregrounded too (gentle, no sound dependency).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Ask for notification permission once; returns true if granted. */
export async function ensureNotifPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

/**
 * Turn the daily practice reminder on or off. When on, schedules one repeating local notification
 * at the given time (default 6:00 PM). Idempotent — always clears the old one first.
 */
export async function setDailyReminder(enabled: boolean, hour = 18, minute = 0): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_ID);
  } catch {
    // none scheduled yet — fine.
  }
  if (!enabled) return;
  const ok = await ensureNotifPermission();
  if (!ok) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_ID,
      content: {
        title: 'Time to practice! 🎤',
        body: 'Fin is waiting — say a few brave words today.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  } catch {
    // Scheduling can fail if permission was revoked between the check and here — ignore quietly.
  }
}
