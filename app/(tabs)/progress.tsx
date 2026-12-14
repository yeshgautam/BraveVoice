import { View } from 'react-native';

import { ProgressBar, StatTile } from '@/components/app/grownup';
import { Card, Icon, IconName, Screen, Section, T } from '@/components/app/ui';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import { CATEGORY_LABELS, CategoryKey, useProgress, XP_PER_STAR, xpToStars } from '@/contexts/progress-context';

// No-emoji: each strategy gets a drawn glyph + candy color, matching constants/strategies.ts.
const CATEGORY_ICON: Record<CategoryKey, { icon: IconName; color: CandyKey }> = {
  'easy-onset': { icon: 'sun', color: 'teal' },
  'stretchy-speech': { icon: 'music', color: 'orange' },
  'slow-speech': { icon: 'timer', color: 'green' },
  'light-contact': { icon: 'heart', color: 'pink' },
  cancellation: { icon: 'sparkle', color: 'purple' },
};
const ORDER: CategoryKey[] = ['easy-onset', 'stretchy-speech', 'slow-speech', 'light-contact', 'cancellation'];

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const BAR_MAX_H = 108;

export default function ProgressScreen() {
  const t = useAppTheme();
  const { totalXP, streakDays, dailyXP, categoryProgress, strategyAttempts, gameStats } = useProgress();
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const stars = xpToStars(totalXP);
  const anyPractice = totalXP > 0 || gamesPlayed > 0;

  // Build the last 7 calendar days (oldest → today). Date keys use the same UTC slice the
  // progress context uses when it records dailyXP, so they line up.
  const byDate = new Map(dailyXP.map((d) => [d.date, d.xp]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return { key, stars: Math.round((byDate.get(key) ?? 0) / XP_PER_STAR), dow: DOW[d.getDay()] };
  });
  const maxStars = Math.max(1, ...week.map((d) => d.stars));
  const weekStars = week.reduce((n, d) => n + d.stars, 0);

  return (
    <Screen title="Progress" subtitle="See how your brave voice grows over time.">
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <StatTile icon="flame" color="orange" value={`${streakDays}`} label="Day streak" />
        <StatTile icon="star" color="yellow" value={`${stars}`} label="Stars earned" />
        <StatTile icon="games" color="blue" value={`${gamesPlayed}`} label="Games played" />
      </View>

      <Section label="This week" color="blue">
        <Card padded>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
            <T size={15} weight="heavy" color={t.subtext}>
              Stars each day
            </T>
            <T size={15} weight="heavy" color={CANDY.yellow[1]}>
              ⭐ {weekStars} this week
            </T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: BAR_MAX_H + 28, gap: 8 }}>
            {week.map((d, i) => {
              const h = d.stars > 0 ? Math.max(8, (d.stars / maxStars) * BAR_MAX_H) : 4;
              const isToday = i === 6;
              return (
                <View key={d.key} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                  <T size={12} weight="heavy" color={d.stars > 0 ? t.text : t.subtext}>
                    {d.stars > 0 ? d.stars : ''}
                  </T>
                  <View
                    style={{
                      width: '72%',
                      height: h,
                      borderRadius: 8,
                      backgroundColor: d.stars > 0 ? CANDY.blue[1] : t.track,
                    }}
                  />
                  <T size={13} weight={isToday ? 'heavy' : 'bold'} color={isToday ? CANDY.blue[1] : t.subtext}>
                    {d.dow}
                  </T>
                </View>
              );
            })}
          </View>
          {weekStars === 0 ? (
            <T size={13} color={t.subtext} style={{ textAlign: 'center', marginTop: 12 }}>
              Play a game to add stars to your week!
            </T>
          ) : null}
        </Card>
      </Section>

      <Section label="Your strategies" color="teal">
        <Card padded>
          {ORDER.map((k, i) => {
            const pct = Math.round((categoryProgress[k] || 0) * 100);
            const { icon, color } = CATEGORY_ICON[k];
            const tint = CANDY[color][1];
            return (
              <View key={k} style={{ gap: 7, marginTop: i ? 18 : 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        backgroundColor: `${tint}22`,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Icon name={icon} size={18} color={tint} strokeWidth={2.4} />
                    </View>
                    <T size={16} weight="bold">
                      {CATEGORY_LABELS[k]}
                    </T>
                  </View>
                  <T size={13} weight="heavy" color={t.subtext}>
                    {strategyAttempts[k] || 0} wins
                  </T>
                </View>
                <ProgressBar value={pct} color={tint} />
              </View>
            );
          })}
        </Card>
      </Section>

      {!anyPractice ? (
        <Card style={{ padding: 22, alignItems: 'center', gap: 6, marginTop: 4 }}>
          <Icon name="sparkle" size={30} color={CANDY.green[1]} strokeWidth={2.4} />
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
