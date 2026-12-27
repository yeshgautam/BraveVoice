// Full BraveVoice Pins collection — reached via "View All" on the Progress screen's Recent
// Achievements (the Pins dock tab was retired; Fin's Closet took its slot). Pins are the
// achievement badges you earn by practicing.

import { View } from 'react-native';

import { PinBadge } from '@/components/app/pin-badge';
import { Screen, Section } from '@/components/app/ui';
import { useProgress, xpToStars } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { getPins } from '@/content/pins';

export default function PinsScreen() {
  const { totalXP, streakDays, dailyXP, strategyAttempts, gameStats } = useProgress();
  const { masteryByStrategy } = useRewardsState();
  const stars = xpToStars(totalXP);
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const pins = getPins({
    totalXP, streakDays, stars, gamesPlayed, masteryByStrategy,
    attemptsTotal: Object.values(strategyAttempts).reduce((n, v) => n + v, 0),
    distinctGames: Object.keys(gameStats).length,
    perfectGames: Object.values(gameStats).filter((g) => g.bestStars >= 3).length,
    daysPracticed: dailyXP.length,
  });
  const earned = pins.filter((p) => p.earned).length;

  return (
    <Screen title="Pins" subtitle="Collect pins as you master each technique." back>
      <Section label="My collection" color="purple" right={`${earned} / ${pins.length}`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, justifyContent: 'space-between' }}>
          {pins.map((p) => (
            <View key={p.key} style={{ width: '31%', alignItems: 'center' }}>
              <PinBadge pin={p} size={84} />
            </View>
          ))}
        </View>
      </Section>
    </Screen>
  );
}
