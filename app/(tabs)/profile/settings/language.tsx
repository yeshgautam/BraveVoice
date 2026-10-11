import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Card, Radio, Screen, Section, T } from '@/components/app/ui';
import { LANGUAGES, useAppTheme } from '@/constants/app-theme';
import { LanguageKey, useSettings } from '@/contexts/settings-context';

export default function LanguageScreen() {
  const t = useAppTheme();
  const { settings, update } = useSettings();
  const current = LANGUAGES[settings.language];
  const keys = Object.keys(LANGUAGES) as LanguageKey[];

  return (
    <Screen title="Language" subtitle="Pick the language the app speaks." back showPending>
      <Card padded style={styles.hero}>
        <Animated.View key={settings.language} entering={FadeIn.duration(250)} style={{ alignItems: 'center', gap: 6 }}>
          <T size={44} weight="heavy" color={t.accent}>
            {current.hello}
          </T>
          <T size={14} color={t.subtext}>
            Menus and Fin&apos;s words in {current.english}
          </T>
        </Animated.View>
      </Card>

      <Section color="teal" label="All languages">
        <Card>
          {keys.map((key, i) => (
            <Pressable
              key={key}
              accessibilityRole="radio"
              accessibilityState={{ selected: key === settings.language }}
              onPress={() => update((s) => ({ ...s, language: key }))}
              style={({ pressed }) => [
                styles.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.border },
                pressed && { opacity: 0.7 },
              ]}>
              <View style={{ flex: 1 }}>
                <T size={17} weight="bold">
                  {LANGUAGES[key].native}
                </T>
                <T size={13.5} color={t.subtext}>
                  {LANGUAGES[key].english}
                </T>
              </View>
              <Radio selected={key === settings.language} />
            </Pressable>
          ))}
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: 30, marginBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 18, minHeight: 66 },
});
