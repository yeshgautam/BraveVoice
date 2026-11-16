// Small real-action helpers so buttons actually DO something (share sheet, email, phone) instead
// of showing a placeholder. All use built-in RN APIs — no extra native modules.

import { Linking, Share } from 'react-native';

/** Open the iOS share sheet with some text (also lets the user copy it). */
export async function shareText(message: string, dialogTitle?: string): Promise<void> {
  try {
    await Share.share({ message }, { dialogTitle });
  } catch {
    // user dismissed — nothing to do
  }
}

/** Open the mail composer. */
export function openEmail(to: string, subject = '', body = ''): void {
  const url = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  Linking.openURL(url).catch(() => {});
}

/** Start a phone call. */
export function openPhone(num: string): void {
  Linking.openURL(`tel:${num.replace(/[^0-9+]/g, '')}`).catch(() => {});
}
