// A reusable search + multi-select word picker sheet. Used by the therapist's Assign screen and by
// Practice → Customize. Pass a pool of words; onConfirm returns the chosen subset.

import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';

const BRAND = '#1A6FA8';

export function WordPicker({
  pool,
  onClose,
  onConfirm,
}: {
  pool: { title: string; words: string[] } | null;
  onClose: () => void;
  onConfirm: (words: string[]) => void;
}) {
  const t = useAppTheme();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (pool) {
      setQ('');
      setSel(new Set());
    }
  }, [pool]);
  if (!pool) return null;
  const query = q.trim().toLowerCase();
  const filtered = (query ? pool.words.filter((w) => w.toLowerCase().includes(query)) : pool.words).slice(0, 150);
  const toggle = (w: string) =>
    setSel((prev) => {
      const n = new Set(prev);
      if (n.has(w)) n.delete(w);
      else n.add(w);
      return n;
    });
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: t.cardSolid }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <T size={20} weight="titleSoft">{pool.title}</T>
            <Bouncy onPress={onClose} accessibilityLabel="Close">
              <Icon name="close" size={24} color={t.label} strokeWidth={2.6} />
            </Bouncy>
          </View>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search words…"
            placeholderTextColor={t.subtext}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.bg }]}
          />
          <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
            {filtered.map((w) => {
              const on = sel.has(w);
              return (
                <Bouncy key={w} waitForFlip={false} onPress={() => toggle(w)} accessibilityLabel={w}>
                  <View style={[styles.chip, on ? { backgroundColor: BRAND } : { borderColor: t.hairline, borderWidth: 1.5 }]}>
                    <T size={14} weight="bold" color={on ? '#FFFFFF' : t.text}>{w}</T>
                  </View>
                </Bouncy>
              );
            })}
            {filtered.length === 0 ? <T size={14} color={t.subtext}>No matches.</T> : null}
          </ScrollView>
          <Bouncy onPress={() => sel.size && onConfirm([...sel])} accessibilityLabel="Add words">
            <View style={[styles.confirm, { backgroundColor: sel.size ? BRAND : t.border }]}>
              <Icon name="check" size={22} color="#FFFFFF" strokeWidth={2.8} />
              <T size={18} weight="title" color="#FFFFFF">
                {sel.size ? `Add ${sel.size} word${sel.size === 1 ? '' : 's'}` : 'Pick some words'}
              </T>
            </View>
          </Bouncy>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000055', alignItems: 'center', justifyContent: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 560, borderRadius: 28, padding: 20, gap: 14 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  input: { borderWidth: 2, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 },
  chip: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  confirm: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 999, paddingVertical: 16 },
});
