// A reusable word picker sheet with an A–Z side rail, search, and "add any word".
// Used by the therapist's Assign screen and by Practice → Customize.
//   • Tap a letter on the left rail to jump to words starting with it.
//   • Type in the search box to filter across every word; if what you typed isn't in the list,
//     an "Add …" button lets you add that exact word/phrase anyway (so any word works).
//   • Multi-select the chips; onConfirm returns the chosen words.

import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';

const BRAND = '#1A6FA8';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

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
  const [letter, setLetter] = useState<string | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (pool) {
      setQ('');
      setLetter(null);
      setSel(new Set());
    }
  }, [pool]);

  // Which first-letters actually have words (so we can dim the empty ones).
  const letterHas = useMemo(() => {
    const s = new Set<string>();
    (pool?.words ?? []).forEach((w) => s.add((w[0] ?? '').toUpperCase()));
    return s;
  }, [pool]);

  const query = q.trim().toLowerCase();

  // When searching → match across all words. Otherwise → the selected letter's words (A by default).
  const visible = useMemo(() => {
    const words = pool?.words ?? [];
    if (query) return words.filter((w) => w.toLowerCase().includes(query)).slice(0, 300);
    const L = letter ?? LETTERS.find((l) => letterHas.has(l)) ?? 'A';
    return words.filter((w) => (w[0] ?? '').toUpperCase() === L).slice(0, 300);
  }, [pool, query, letter, letterHas]);

  // Offer to add exactly what was typed, when it's not already an existing word.
  const typed = q.trim().toLowerCase();
  const canAddTyped = typed.length >= 1 && !(pool?.words ?? []).some((w) => w.toLowerCase() === typed);

  if (!pool) return null;

  const toggle = (w: string) =>
    setSel((prev) => {
      const n = new Set(prev);
      if (n.has(w)) n.delete(w);
      else n.add(w);
      return n;
    });

  const activeLetter = letter ?? LETTERS.find((l) => letterHas.has(l)) ?? 'A';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: t.cardSolid }]} onPress={() => {}}>
          <View style={styles.head}>
            <T size={22} weight="titleSoft">{pool.title}</T>
            <Bouncy onPress={onClose} accessibilityLabel="Close">
              <View style={[styles.closeBtn, { backgroundColor: t.bg }]}>
                <Icon name="close" size={22} color={t.label} strokeWidth={2.8} />
              </View>
            </Bouncy>
          </View>

          <View style={[styles.search, { borderColor: t.border, backgroundColor: t.bg }]}>
            <Icon name="search" size={20} color={t.subtext} strokeWidth={2.4} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search any word…"
              placeholderTextColor={t.subtext}
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.input, { color: t.text }]}
            />
            {q ? (
              <Bouncy onPress={() => setQ('')} accessibilityLabel="Clear search" waitForFlip={false}>
                <Icon name="close" size={18} color={t.subtext} strokeWidth={2.6} />
              </Bouncy>
            ) : null}
          </View>

          <View style={styles.body}>
            {/* A–Z rail (hidden while searching) */}
            {query ? null : (
              <ScrollView
                style={styles.rail}
                contentContainerStyle={styles.railInner}
                showsVerticalScrollIndicator={false}>
                {LETTERS.map((L) => {
                  const has = letterHas.has(L);
                  const on = L === activeLetter;
                  return (
                    <Pressable
                      key={L}
                      disabled={!has}
                      onPress={() => setLetter(L)}
                      style={[styles.letter, on && { backgroundColor: BRAND }]}
                      accessibilityLabel={`Words starting with ${L}`}>
                      <T size={14} weight="heavy" color={on ? '#FFFFFF' : has ? t.text : t.hairline}>
                        {L}
                      </T>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.chips}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {canAddTyped ? (
                <Bouncy onPress={() => toggle(typed)} accessibilityLabel={`Add ${typed}`} waitForFlip={false}>
                  <View style={[styles.addChip, sel.has(typed) ? { backgroundColor: BRAND } : { borderColor: BRAND, borderWidth: 2 }]}>
                    <Icon name={sel.has(typed) ? 'check' : 'plus'} size={16} color={sel.has(typed) ? '#FFFFFF' : BRAND} strokeWidth={2.8} />
                    <T size={14} weight="heavy" color={sel.has(typed) ? '#FFFFFF' : BRAND}>
                      Add “{typed}”
                    </T>
                  </View>
                </Bouncy>
              ) : null}
              {visible.map((w) => {
                const on = sel.has(w);
                return (
                  <Bouncy key={w} waitForFlip={false} onPress={() => toggle(w)} accessibilityLabel={w}>
                    <View style={[styles.chip, on ? { backgroundColor: BRAND } : { borderColor: t.hairline, borderWidth: 1.5 }]}>
                      <T size={15} weight="bold" color={on ? '#FFFFFF' : t.text}>{w}</T>
                    </View>
                  </Bouncy>
                );
              })}
              {visible.length === 0 && !canAddTyped ? <T size={14} color={t.subtext}>No matches.</T> : null}
            </ScrollView>
          </View>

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
  sheet: { width: '100%', maxWidth: 640, height: '82%', borderRadius: 28, padding: 20, gap: 14 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  closeBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderRadius: 16, paddingHorizontal: 16, height: 54 },
  input: { flex: 1, fontSize: 18 },
  body: { flex: 1, flexDirection: 'row', gap: 12 },
  rail: { width: 40, flexGrow: 0 },
  railInner: { gap: 4, alignItems: 'center', paddingVertical: 2 },
  letter: { width: 32, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4, paddingBottom: 20 },
  chip: { borderRadius: 999, paddingHorizontal: 15, paddingVertical: 10 },
  addChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 15, paddingVertical: 10 },
  confirm: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 999, paddingVertical: 16 },
});
