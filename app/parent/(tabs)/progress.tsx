// Parent Progress — fluency over time vs. the target, the 5 strategies, game achievements, areas to
// encourage, and a progress report download.

import { useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BigButton, GREEN, Label, LineChart, ProgressBar } from '@/components/app/grownup';
import { Card, Icon, IconName, IconTile, Screen, T } from '@/components/app/ui';
import { Bouncy } from '@/components/app/glass';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import {
  ACHIEVEMENT_BADGES,
  CHILD,
  ENCOURAGEMENT_INSIGHTS,
  FLUENCY_TARGET,
  FLUENCY_TREND,
  FLUENCY_TREND_LABELS,
  STRATEGY_BREAKDOWN,
} from '@/constants/parent-data';
import { shareText } from '@/lib/actions';
import { getSession } from '@/lib/accounts/session';
import { listStudentsForParent } from '@/lib/accounts/store';

const STRATEGY_LOOK: Record<string, { icon: IconName; color: CandyKey }> = {
  'easy-onset': { icon: 'sun', color: 'teal' },
  'slow-speech': { icon: 'timer', color: 'green' },
  'stretchy-speech': { icon: 'music', color: 'orange' },
  'light-contact': { icon: 'heart', color: 'pink' },
  cancellations: { icon: 'sparkle', color: 'purple' },
};
const BADGE_LOOK: Record<string, { icon: IconName; color: CandyKey }> = {
  'first-strike': { icon: 'star', color: 'pink' },
  'on-fire': { icon: 'flame', color: 'orange' },
  'triple-star': { icon: 'star', color: 'yellow' },
  'easy-onset-master': { icon: 'trophy', color: 'teal' },
  'smooth-talker': { icon: 'music', color: 'blue' },
  'ice-legend': { icon: 'sparkle', color: 'purple' },
};
const INSIGHT_ICON: Record<string, IconName> = { lowest: 'chart', inactive: 'calendar' };

export default function ParentProgressScreen() {
  const t = useAppTheme();
  const { width } = useWindowDimensions();
  const improvement = FLUENCY_TREND[FLUENCY_TREND.length - 1] - FLUENCY_TREND[0];
  const chartW = Math.min(width, 1180) - 80 - 48;
  const session = getSession();
  const account = session?.role === 'parent' ? session.account : null;
  const child = account ? listStudentsForParent(account.id)[0] : null;
  const [range, setRange] = useState('This week');

  const pickRange = () =>
    Alert.alert('Date range', 'Choose a range', [
      { text: 'This week', onPress: () => setRange('This week') },
      { text: 'This month', onPress: () => setRange('This month') },
      { text: 'All time', onPress: () => setRange('All time') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <Screen
      title="Progress"
      subtitle={`${CHILD.name}'s fluency, strategies and achievements.`}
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
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card padded>
          <T size={20} weight="titleSoft" style={{ marginBottom: 10 }}>
            Fluency Score Over Time
          </T>
          <LineChart
            width={chartW}
            values={FLUENCY_TREND}
            target={FLUENCY_TARGET[0]}
            labels={FLUENCY_TREND_LABELS}
            seriesLabel="Fluency Score"
          />
          <View style={styles.improve}>
            <Icon name="chart" size={20} color={GREEN} strokeWidth={2.6} />
            <T size={17} weight="heavy" color={GREEN}>
              Your child improved {improvement}% this month!
            </T>
          </View>
        </Card>
      </Animated.View>

      <View style={styles.cols}>
        <View style={{ flex: 1.3 }}>
          <Label text="Strategy breakdown" />
          <Card>
            {STRATEGY_BREAKDOWN.map((s, i) => {
              const look = STRATEGY_LOOK[s.key];
              return (
                <View
                  key={s.key}
                  style={[
                    styles.strategy,
                    i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline },
                  ]}>
                  <IconTile icon={look.icon} color={look.color} size={46} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={styles.between}>
                      <T size={17} weight="bold">
                        {s.name}
                      </T>
                      <T size={17} weight="title" color={CANDY[look.color][1]}>
                        {s.score}%
                      </T>
                    </View>
                    <ProgressBar value={s.score} color={CANDY[look.color][1]} />
                    <T size={13} color={t.subtext}>
                      {s.sessions} sessions · Best: {s.bestGame}
                    </T>
                  </View>
                </View>
              );
            })}
          </Card>
        </View>

        <View style={{ flex: 1 }}>
          <Label text="Game achievements" />
          <View style={styles.badges}>
            {ACHIEVEMENT_BADGES.map((b) => {
              const look = BADGE_LOOK[b.key];
              return (
                <Card key={b.key} style={[styles.badge, !b.earned && { opacity: 0.5 }]}>
                  {b.earned ? (
                    <IconTile icon={look.icon} color={look.color} size={52} />
                  ) : (
                    <View style={[styles.locked, { backgroundColor: t.track }]}>
                      <Icon name="lock" size={24} color={t.subtext} strokeWidth={2.4} />
                    </View>
                  )}
                  <T size={14} weight="bold" style={{ textAlign: 'center' }} color={b.earned ? t.text : t.subtext}>
                    {b.name}
                  </T>
                  {b.earned ? (
                    <T size={12} color={t.subtext}>
                      {b.dateEarned}
                    </T>
                  ) : null}
                </Card>
              );
            })}
          </View>

          <Label text="Areas to encourage" />
          <View style={{ gap: 12 }}>
            {ENCOURAGEMENT_INSIGHTS.map((ins) => (
              <Card key={ins.key} style={styles.insight} tint="blue">
                <Icon name={INSIGHT_ICON[ins.key] ?? 'sparkle'} size={22} color="#1A6FA8" strokeWidth={2.4} />
                <T size={15} weight="bold" color="#1A6FA8" style={{ flex: 1 }}>
                  {ins.text}
                </T>
              </Card>
            ))}
          </View>
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <BigButton
          label="Download Progress Report"
          icon="download"
          variant="outline"
          onPress={() =>
            shareText(
              `BraveVoice progress report for ${child?.name ?? CHILD.name} (${range})`,
              'Progress report'
            )
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  range: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 52, borderRadius: 26 },
  improve: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  strategy: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  badge: { width: '31%', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 6, gap: 6 },
  locked: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  insight: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
});
