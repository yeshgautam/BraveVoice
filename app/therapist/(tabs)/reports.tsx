// Therapist Reports — the week's totals, class fluency vs. target, performance per strategy,
// students needing attention, and export.

import { useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { shareText } from '@/lib/actions';
import { AMBER, BigButton, CORAL, Label, LineChart, Pill, ProgressBar, StatTile } from '@/components/app/grownup';
import { Card, Icon, IconName, Screen, T } from '@/components/app/ui';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import {
  STRATEGY_PERFORMANCE,
  STUDENTS,
  WEEKDAY_LABELS_SHORT,
  WEEKLY_CLASS_AVERAGE,
  WEEKLY_TARGET_SCORE,
} from '@/constants/therapist-data';

const SUMMARY: { key: string; value: string; label: string; icon: IconName; color: CandyKey }[] = [
  { key: 'sessions', value: '24', label: 'Total Sessions', icon: 'calendar', color: 'blue' },
  { key: 'fluency', value: '78%', label: 'Average Fluency', icon: 'chart', color: 'green' },
  { key: 'strategy', value: 'Easy Onset', label: 'Most Practiced', icon: 'sun', color: 'teal' },
];
const STRATEGY_COLOR: Record<string, CandyKey> = {
  'easy-onset': 'teal',
  'slow-speech': 'green',
  'stretchy-speech': 'orange',
  'light-contact': 'pink',
  cancellations: 'purple',
};

const tier = (score: number): 'alert' | 'warning' | null => (score < 50 ? 'alert' : score < 70 ? 'warning' : null);

export default function TherapistReportsScreen() {
  const t = useAppTheme();
  const { width } = useWindowDimensions();
  const chartW = Math.min(width, 1180) - 80 - 48;
  const attention = STUDENTS.map((s) => ({ ...s, tier: tier(s.fluencyScore) })).filter((s) => s.tier);
  const [range, setRange] = useState('This week');

  const pickRange = () =>
    Alert.alert('Date range', 'Choose a range', [
      { text: 'This week', onPress: () => setRange('This week') },
      { text: 'This month', onPress: () => setRange('This month') },
      { text: 'All time', onPress: () => setRange('All time') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const exportReport = () =>
    shareText(
      `BraveVoice caseload report (${range}) — generated from the app.\n` +
        SUMMARY.map((s) => `${s.label}: ${s.value}`).join('\n'),
      'Export report'
    );

  return (
    <Screen
      title="Reports"
      subtitle="How your caseload is doing this week."
      right={
        <Bouncy onPress={pickRange} accessibilityLabel="Date range">
          <Card style={styles.range}>
            <Icon name="calendar" size={18} color={t.text} strokeWidth={2.2} />
            <T size={15} weight="bold">
              {range}
            </T>
            <Icon name="chevron" size={16} color={t.label} strokeWidth={2.6} />
          </Card>
        </Bouncy>
      }>
      <Animated.View entering={FadeInDown.springify().damping(14)} style={styles.stats}>
        {SUMMARY.map((s) => (
          <StatTile key={s.key} icon={s.icon} color={s.color} value={s.value} label={s.label} />
        ))}
      </Animated.View>

      <Label text="Class fluency over time" />
      <Card padded>
        <LineChart
          width={chartW}
          values={WEEKLY_CLASS_AVERAGE}
          target={WEEKLY_TARGET_SCORE[0]}
          labels={WEEKDAY_LABELS_SHORT}
          seriesLabel="Class Average"
        />
      </Card>

      <View style={styles.cols}>
        <View style={{ flex: 1.2 }}>
          <Label text="Strategy performance" />
          <Card padded style={{ gap: 16 }}>
            {STRATEGY_PERFORMANCE.map((s) => {
              const c = CANDY[STRATEGY_COLOR[s.key] ?? 'blue'][1];
              return (
                <View key={s.key} style={styles.bar}>
                  <T size={16} weight="bold" style={{ width: 150 }}>
                    {s.label}
                  </T>
                  <ProgressBar value={s.score} color={c} height={14} />
                  <T size={16} weight="heavy" color={c} style={{ width: 50, textAlign: 'right' }}>
                    {s.score}%
                  </T>
                </View>
              );
            })}
          </Card>
        </View>
        <View style={{ flex: 1 }}>
          <Label text="Students needing attention" />
          <View style={{ gap: 12 }}>
            {attention.map((s) => (
              <Card
                key={s.id}
                style={[styles.attn, { borderLeftWidth: 6, borderLeftColor: s.tier === 'alert' ? CORAL : AMBER }]}>
                <View style={{ flex: 1 }}>
                  <T size={18} weight="titleSoft">
                    {s.name}
                  </T>
                  <T size={14} color={t.subtext}>
                    {s.fluencyScore}% fluency · {s.lastActive.replace('Active ', 'Last active ')}
                  </T>
                </View>
                <Pill
                  label={s.tier === 'alert' ? 'Alert' : 'Warning'}
                  color={s.tier === 'alert' ? CORAL : '#B7791F'}
                  solid
                />
              </Card>
            ))}
          </View>
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <BigButton
          label="Export Report"
          icon="share"
          variant="outline"
          onPress={exportReport}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  range: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 52, borderRadius: 26 },
  stats: { flexDirection: 'row', gap: 16 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  attn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
});
