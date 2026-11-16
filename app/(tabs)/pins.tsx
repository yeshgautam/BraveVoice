import { View } from 'react-native';

import { Card, Screen, Section, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { useProgress, xpToStars } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { STRATEGIES, STRATEGY_META } from '@/contexts/strategy-context';

type Pin = { key: string; emoji: string; label: string; earned: boolean };

export default function PinsScreen() {
  const t = useAppTheme();
  const { totalXP, streakDays, gameStats } = useProgress();
  const { masteryByStrategy } = useRewardsState();
  const stars = xpToStars(totalXP);
  const games = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);

  const pins: Pin[] = [
    { key: 'first', emoji: '🌟', label: 'First Word', earned: totalXP > 0 },
    { key: 'streak3', emoji: '🔥', label: '3-Day Streak', earned: streakDays >= 3 },
    { key: 'streak7', emoji: '🏕️', label: '7-Day Streak', earned: streakDays >= 7 },
    { key: 'streak30', emoji: '❄️', label: '30-Day Streak', earned: streakDays >= 30 },
    { key: 'stars25', emoji: '⭐', label: '25 Stars', earned: stars >= 25 },
    { key: 'stars100', emoji: '💫', label: '100 Stars', earned: stars >= 100 },
    { key: 'games5', emoji: '🎲', label: '5 Games', earned: games >= 5 },
    { key: 'games15', emoji: '🎮', label: '15 Games', earned: games >= 15 },
    { key: 'games30', emoji: '🏆', label: '30 Games', earned: games >= 30 },
    ...STRATEGIES.map((s) => ({
      key: `pro-${s.key}`,
      emoji: STRATEGY_META[s.key].icon,
      label: `${STRATEGY_META[s.key].label} Pro`,
      earned: masteryByStrategy[s.key].tier !== 'bronze',
    })),
    { key: 'grandmaster', emoji: '👑', label: 'All Gold', earned: STRATEGIES.every((s) => masteryByStrategy[s.key].tier === 'gold') },
  ];
  const earned = pins.filter((p) => p.earned).length;

  return (
    <Screen title="Pins" subtitle="Collect pins as you master each technique.">
      <Section label="My collection" color="purple" right={`${earned} / ${pins.length}`}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {pins.map((p) => (
            <Card
              key={p.key}
              style={{ width: '31%', alignItems: 'center', gap: 6, padding: 14, opacity: p.earned ? 1 : 0.45 }}>
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: p.earned ? '#FFF3D6' : t.track,
                }}>
                <T size={30}>{p.earned ? p.emoji : '🔒'}</T>
              </View>
              <T size={12} weight="bold" numberOfLines={2} style={{ textAlign: 'center' }}>
                {p.label}
              </T>
            </Card>
          ))}
        </View>
      </Section>
    </Screen>
  );
}
