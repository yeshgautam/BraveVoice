import { Pressable, StyleSheet, View } from 'react-native';

import { DesignPicker } from '@/components/app/design-picker';
import { Card, DayNightSwitch, Icon, Row, Screen, Section, Segmented, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { ACCENTS, DESIGNS, TEXT_SIZES, UI_STYLES, useAppTheme } from '@/constants/app-theme';
import { AccentKey, TextSizeKey, UiStyleKey, useSettings } from '@/contexts/settings-context';

export default function AppearanceScreen() {
  const t = useAppTheme();
  const { settings, update } = useSettings();

  return (
    <Screen title="Appearance" subtitle="Colors, text and shapes — see it change as you pick." back showPending>
      <PreviewChat />

      <Section color="purple" label="UI design" right={DESIGNS[settings.design].name}>
        <Card padded>
          <DesignPicker value={settings.design} onChange={(design) => update((s) => ({ ...s, design }))} />
        </Card>
      </Section>

      <Card style={{ marginBottom: 24 }}>
        <Row
          icon={settings.dark ? 'moon' : 'sun'}
          title={settings.dark ? 'Dark mode' : 'Light mode'}
          subtitle={settings.dark ? 'Easy on the eyes at night' : 'Bright and clear'}
          right={<DayNightSwitch dark={settings.dark} onChange={(dark) => update((s) => ({ ...s, dark }))} />}
        />
      </Card>

      <Section color="pink" label="Theme color" right={ACCENTS[settings.accent].name}>
        <Card padded style={styles.swatches}>
          {(Object.keys(ACCENTS) as AccentKey[]).map((key) => {
            const selected = key === settings.accent;
            const color = ACCENTS[key].color;
            return (
              <Pressable
                key={key}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={ACCENTS[key].name}
                onPress={() => update((s) => ({ ...s, accent: key }))}
                style={[styles.swatchRing, { borderColor: selected ? color : 'transparent' }]}>
                <View style={[styles.swatch, { backgroundColor: color }]}>
                  {selected ? <Icon name="check" size={20} color="#FFFFFF" strokeWidth={3} /> : null}
                </View>
              </Pressable>
            );
          })}
        </Card>
      </Section>

      <Section color="teal" label="Text size" right={TEXT_SIZES[settings.textSize].name}>
        <Card padded>
          <Segmented
            options={(Object.keys(TEXT_SIZES) as TextSizeKey[]).map((k) => ({ key: k, label: TEXT_SIZES[k].name }))}
            value={settings.textSize}
            onChange={(textSize) => update((s) => ({ ...s, textSize }))}
            height={58}
            render={(key, selected) => (
              <T
                size={14 + (Object.keys(TEXT_SIZES) as TextSizeKey[]).indexOf(key) * 4}
                weight="bold"
                color={selected ? t.accent : t.subtext}>
                Aa
              </T>
            )}
          />
        </Card>
      </Section>

      <Section color="blue" label="UI style" right={UI_STYLES[settings.uiStyle].name}>
        <Card padded>
          <Segmented
            options={(Object.keys(UI_STYLES) as UiStyleKey[]).map((k) => ({ key: k, label: UI_STYLES[k].name }))}
            value={settings.uiStyle}
            onChange={(uiStyle) => update((s) => ({ ...s, uiStyle }))}
            height={110}
            render={(key, selected) => (
              <View style={{ alignItems: 'center', gap: 10 }}>
                <View
                  style={[
                    styles.miniCard,
                    { borderRadius: UI_STYLES[key].radius * 0.55, backgroundColor: t.card, borderColor: t.border },
                  ]}>
                  <View
                    style={[
                      styles.miniBar,
                      { borderRadius: UI_STYLES[key].radius * 0.3, backgroundColor: selected ? t.accent : t.track },
                    ]}
                  />
                </View>
                <T size={14} weight="bold" color={selected ? t.accent : t.subtext}>
                  {UI_STYLES[key].name}
                </T>
              </View>
            )}
          />
        </Card>
      </Section>
    </Screen>
  );
}

/** A tiny chat with Fin that re-renders in the current theme, color, text size and style. */
function PreviewChat() {
  const t = useAppTheme();
  const bubble = Math.max(8, t.radius);
  return (
    <Card padded style={{ marginBottom: 16, gap: 12 }}>
      <View style={styles.finRow}>
        <View style={[styles.finAvatar, { backgroundColor: t.accentSoft }]}>
          <WavingFin size={58} pose="idle" still />
        </View>
        <View style={[styles.bubble, { backgroundColor: t.raised, borderRadius: bubble, borderTopLeftRadius: 4 }]}>
          <T size={15}>Ready for today&apos;s practice?</T>
        </View>
      </View>
      <View
        style={[
          styles.bubble,
          styles.kidBubble,
          { backgroundColor: t.accent, borderRadius: bubble, borderTopRightRadius: 4 },
        ]}>
        <T size={15} weight="bold" color="#FFFFFF">
          Yes, let&apos;s go!
        </T>
      </View>
      <View style={[styles.input, { backgroundColor: t.raised, borderRadius: bubble, borderColor: t.border }]}>
        <T size={14} color={t.subtext} style={{ flex: 1 }}>
          Ask Fin anything…
        </T>
        <View style={[styles.send, { backgroundColor: t.accent }]}>
          <Icon name="chevron" size={16} color="#FFFFFF" strokeWidth={3} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', justifyContent: 'space-between' },
  swatchRing: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, padding: 4 },
  swatch: { flex: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  miniCard: { width: 72, height: 44, borderWidth: 1, padding: 8, justifyContent: 'center' },
  miniBar: { height: 10, width: 34 },
  finRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  finAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  bubble: { paddingHorizontal: 16, paddingVertical: 10, maxWidth: '75%' },
  kidBubble: { alignSelf: 'flex-end' },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  send: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-90deg' }],
  },
});
