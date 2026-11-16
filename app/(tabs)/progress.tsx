import { View } from 'react-native';

import { ProgressBar, StatTile } from '@/components/app/grownup';
import { Card, Screen, Section, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { CATEGORY_LABELS, CategoryKey, useProgress, xpToStars } from '@/contexts/progress-context';

const CATEGORY_ICON: Record<CategoryKey, string> = {
  'easy-onset': '🌬️',
  'stretchy-speech': '🎈',
  'slow-speech': '🐢',
  'light-contact': '🪶',
  'cancellation': '🔁',
};
const ORDER: CategoryKey[] = ['easy-onset', 'stretchy-speech', 'slow-speech', 'light-contact', 'cancellation'];

export default function ProgressScreen() {
  const t = useAppTheme();
  const { totalXP, streakDays, categoryProgress, strategyAttempts, gameStats } = useProgress();
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const stars = xpToStars(totalXP);
  const anyPractice = totalXP > 0 || gamesPlayed > 0;

  return (
    <Screen title="Progress" subtitle="See how your brave voice grows over time.">
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <StatTile icon="flame" color="orange" value={`${streakDays}`} label={streakDays === 1 ? 'Day streak' : 'Day streak'} />
        <StatTile icon="star" color="yellow" value={`${stars}`} label="Stars earned" />
        <StatTile icon="games" color="blue" value={`${gamesPlayed}`} label="Games played" />
      </View>

      <Section label="Your strategies" color="teal">
        <Card padded>
          {ORDER.map((k, i) => {
            const pct = Math.round((categoryProgress[k] || 0) * 100);
            return (
              <View key={k} style={{ gap: 7, marginTop: i ? 18 : 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <T size={16} weight="bold">
                    {CATEGORY_ICON[k]}  {CATEGORY_LABELS[k]}
                  </T>
                  <T size={13} weight="heavy" color={t.subtext}>
                    {strategyAttempts[k] || 0} wins
                  </T>
                </View>
                <ProgressBar value={pct} />
              </View>
            );
          })}
        </Card>
      </Section>

      {!anyPractice ? (
        <Card style={{ padding: 22, alignItems: 'center', gap: 6, marginTop: 4 }}>
          <T size={30}>🌱</T>
          <T size={16} weight="titleSoft">
            Nothing here yet
          </T>
          <T size={14} color={t.subtext} style={{ textAlign: 'center' }}>
            Play a game and say your words to start growing your progress!
          </T>
        </Card>
      ) : null}
    </Screen>
  );
}
