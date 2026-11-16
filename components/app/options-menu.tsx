// A reusable "⋮" (three-dot) overflow menu. Tap the dots → a small sheet of actions. Used anywhere
// an item needs options (student cards, game cards, list rows, grown-up actions). Theme-aware and
// works in portrait + landscape.

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Icon, IconName, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';

export type MenuOption = {
  label: string;
  icon?: IconName;
  destructive?: boolean;
  onPress: () => void;
};

export function OptionsMenu({
  options,
  label = 'Options',
  size = 24,
}: {
  options: MenuOption[];
  label?: string;
  size?: number;
}) {
  const t = useAppTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        hitSlop={10}
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, pressed && { opacity: 0.5 }]}>
        <Icon name="more" size={size} color={t.label} strokeWidth={3} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        supportedOrientations={['portrait', 'landscape']}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: t.card, borderColor: t.border }]}>
            {options.map((o, i) => (
              <Pressable
                key={o.label}
                accessibilityRole="button"
                onPress={() => {
                  setOpen(false);
                  // let the modal dismiss before the action navigates / alerts
                  setTimeout(o.onPress, 60);
                }}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                  pressed && { opacity: 0.55 },
                ]}>
                {o.icon ? (
                  <Icon name={o.icon} size={20} color={o.destructive ? '#E5484D' : t.label} strokeWidth={2.4} />
                ) : (
                  <View style={{ width: 20 }} />
                )}
                <T size={16} weight="bold" color={o.destructive ? '#E5484D' : t.text}>
                  {o.label}
                </T>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(10,16,30,0.35)', alignItems: 'center', justifyContent: 'center', padding: 40 },
  sheet: { minWidth: 240, borderRadius: 20, borderWidth: 1, overflow: 'hidden', paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 16 },
});
