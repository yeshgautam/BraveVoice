// Parent Progress — REAL data: fluency over recent sessions, a per-strategy breakdown, focus areas,
// and a shareable summary. No mock charts/badges — everything comes from the child's cloud sessions.

import { useWindowDimensions, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { BigButton, GREEN, Label, LineChart, ProgressBar } from '@/components/app/grownup';
import { Card, Icon, IconName, IconTile, Screen, T } from '@/components/app/ui';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import { getSession } from '@/lib/accounts/session';
import { shareText } from '@/lib/actions';
import { useChildProgress } from '@/hooks/use-child-progress';
import { useMyStudents } from '@/hooks/use-my-students';

// Map a strategy's display name to an icon/color (falls back gracefully for anything unknown).
const STRATEGY_LOOK: Record<string, { icon: IconName; color: CandyKey }> = {
  'Easy Onset': { icon: 'sun', color: 'teal' },
  'Slow Speech': { icon: 'timer', color: 'green' },
  'Stretchy Speech': { icon: 'music', color: 'orange' },
  'Light Contact': { icon: 'heart', color: 'pink' },
  Cancellations: { icon: 'sparkle', color: 'purple' },
  Any: { icon: 'star', color: 'blue' },
};
const lookFor = (name: string) => STRATEGY_LOOK[name] ?? { icon: 'star' as IconName, color: 'blue' as CandyKey };

export default function ParentProgressScreen() {
  const t = useAppTheme();
  const { width } = useWindowDimensions();
  const { child } = useMyStudents();
  const p = useChildProgress(child?.studentCode);
  const chartW = Math.min(width, 1180) - 80 - 48;
  const childName = child?.name || 'your child';

  if (!child) {
    return (
      <Screen title="Progress" subtitle="Connect to your child to see their progress.">
        <Card padded style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <T size={18} weight="titleSoft">No child linked yet</T>
          <T size={15} color={t.subtext} style={{ textAlign: 'center' }}>
            Add your child&apos;s code in Settings to see their fluency and strategies here.
          </T>
        </Card>
      </Screen>
    );
  }

  // Fluency over the last up-to-10 sessions, oldest → newest.
  const fluencyPts = p.sessions
    .filter((s) => s.fluencyScore > 0)
    .slice(0, 10)
    .reverse()
    .map((s) => s.fluencyScore);
  const improvement = fluencyPts.length >= 2 ? fluencyPts[fluencyPts.length - 1] - fluencyPts[0] : 0;

  return (
    <Screen title="Progress" subtitle={`${childName}'s fluency, strategies and focus areas.`}>
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card padded>
          <T size={20} weight="titleSoft" style={{ marginBottom: 10 }}>
            Fluency over recent sessions
          </T>
          {fluencyPts.length >= 2 ? (
            <>
              <LineChart
                width={chartW}
                values={fluencyPts}
                target={80}
                labels={fluencyPts.map((_, i) => `#${i + 1}`)}
                seriesLabel="Fluency score"
              />
              {improvement > 0 ? (
                <View style={styles.improve}>
                  <Icon name="chart" size={20} color={GREEN} strokeWidth={2.6} />
                  <T size={17} weight="heavy" color={GREEN}>
                    Up {improvement}% since the first of these sessions!
                  </T>
                </View>
              ) : null}
            </>
          ) : (
            <T size={15} color={t.subtext}>
              {p.stats.sessionsCount > 0
                ? 'A little more practice and the fluency trend will appear here.'
                : `When ${childName} plays a few games, their fluency trend shows up here.`}
            </T>
          )}
        </Card>
      </Animated.View>

      <View style={styles.cols}>
        <View style={{ flex: 1.3 }}>
          <Label text="Strategy breakdown" />
          <Card>
            {p.strategies.length === 0 ? (
              <View style={{ padding: 18 }}>
                <T size={15} color={t.subtext}>No sessions yet.</T>
              </View>
            ) : (
              p.strategies.map((s, i) => {
                const look = lookFor(s.name);
                return (
                  <View
                    key={s.name}
                    style={[styles.strategy, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline }]}>
                    <IconTile icon={look.icon} color={look.color} size={46} />
                    <View style={{ flex: 1, gap: 6 }}>
                      <View style={styles.between}>
                        <T size={17} weight="bold">{s.name}</T>
                        <T size={17} weight="title" color={CANDY[look.color][1]}>
                          {s.score ? `${s.score}%` : '—'}
                        </T>
                      </View>
                      <ProgressBar value={s.score} color={CANDY[look.color][1]} />
                      <T size={13} color={t.subtext}>
                        {s.sessions} session{s.sessions === 1 ? '' : 's'}
                      </T>
                    </View>
                  </View>
                );
              })
            )}
          </Card>
        </View>

        <View style={{ flex: 1 }}>
          <Label text="Focus areas" />
          <View style={{ gap: 12 }}>
            {p.focus.weakestStrategy ? (
              <Card style={styles.insight} tint="blue">
                <Icon name="chart" size={22} color="#1A6FA8" strokeWidth={2.4} />
                <T size={15} weight="bold" color="#1A6FA8" style={{ flex: 1 }}>
                  Keep practicing {p.focus.weakestStrategy} — it&apos;s the lowest right now.
                </T>
              </Card>
            ) : null}
            {p.focus.topDisfluency ? (
              <Card style={styles.insight} tint="blue">
                <Icon name="mic" size={22} color="#1A6FA8" strokeWidth={2.4} />
                <T size={15} weight="bold" color="#1A6FA8" style={{ flex: 1 }}>
                  Most common so far: {p.focus.topDisfluency.toLowerCase()}.
                </T>
              </Card>
            ) : null}
            {!p.focus.weakestStrategy && !p.focus.topDisfluency ? (
              <Card padded>
                <T size={15} color={t.subtext}>
                  Focus areas appear once {childName} has practiced a few times.
                </T>
              </Card>
            ) : null}
          </View>
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <BigButton
          label="Share Progress Summary"
          icon="share"
          variant="outline"
          onPress={() =>
            shareText(
              `BraveVoice — ${childName}: ${p.stats.sessionsCount} sessions, ${p.stats.totalStars} stars, ` +
                `${p.stats.avgFluency || 0}% average fluency.`,
              'Progress summary'
            )
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  improve: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  strategy: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  insight: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
});
