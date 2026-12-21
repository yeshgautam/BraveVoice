import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { ProgressBar } from '@/components/app/grownup';
import { PinBadge } from '@/components/app/pin-badge';
import { Card, Icon, IconName, Screen, Section, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import { CATEGORY_LABELS, CategoryKey, useProgress, XP_PER_STAR, xpToStars } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { getPins } from '@/content/pins';

// No-emoji: each strategy gets a drawn glyph + candy color, matching constants/strategies.ts.
const CATEGORY_ICON: Record<CategoryKey, { icon: IconName; color: CandyKey }> = {
  'easy-onset': { icon: 'sun', color: 'teal' },
  'stretchy-speech': { icon: 'music', color: 'orange' },
  'slow-speech': { icon: 'timer', color: 'green' },
  'light-contact': { icon: 'heart', color: 'pink' },
  cancellation: { icon: 'sparkle', color: 'purple' },
};
const ORDER: CategoryKey[] = ['easy-onset', 'stretchy-speech', 'slow-speech', 'light-contact', 'cancellation'];
const DOW_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** One of the three headline stat cards. */
function StatCard({
  icon,
  color,
  value,
  label,
  chip,
  accent,
}: {
  icon: IconName;
  color: CandyKey;
  value: string;
  label: string;
  chip?: string;
  accent?: IconName;
}) {
  const t = useAppTheme();
  const tint = CANDY[color][1];
  return (
    <Card style={{ flex: 1, padding: 13, gap: 7 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: `${tint}22`, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={19} color={tint} strokeWidth={2.4} fill={icon === 'star'} />
        </View>
        {chip ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: `${CANDY.purple[1]}1F`, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999 }}>
            <T size={11} weight="heavy" color={CANDY.purple[1]}>
              {chip}
            </T>
          </View>
        ) : accent ? (
          <Icon name={accent} size={18} color={CANDY.orange[1]} strokeWidth={2.4} fill />
        ) : null}
      </View>
      <T size={26} weight="title">
        {value}
      </T>
      <T size={12.5} color={t.subtext}>
        {label}
      </T>
    </Card>
  );
}

/** Smooth area + line chart of the last 7 days' XP. */
function WeeklyChart({ data, weekXP }: { data: { dow: string; xp: number }[]; weekXP: number }) {
  const t = useAppTheme();
  const W = 320;
  const H = 150;
  const PAD = 12;
  const BASE = H - 20;
  const max = Math.max(1, ...data.map((d) => d.xp));
  const n = data.length;
  const x = (i: number) => PAD + (i * (W - 2 * PAD)) / (n - 1);
  const y = (v: number) => 14 + (1 - v / max) * (BASE - 14);
  const pts = data.map((d, i) => ({ x: x(i), y: y(d.xp) }));
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[n - 1].x.toFixed(1)} ${BASE} L${pts[0].x.toFixed(1)} ${BASE} Z`;

  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: `${CANDY.yellow[1]}26`, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 }}>
          <Icon name="star" size={13} color="#E7A900" fill strokeWidth={1.5} />
          <T size={13} weight="heavy" color="#B8860B">
            {weekXP} XP
          </T>
        </View>
      </View>
      <Svg width="100%" height={168} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <SvgGradient id="wk-area" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={CANDY.purple[1]} stopOpacity={0.28} />
            <Stop offset="1" stopColor={CANDY.purple[1]} stopOpacity={0.02} />
          </SvgGradient>
        </Defs>
        <Path d={area} fill="url(#wk-area)" />
        <Path d={line} stroke={CANDY.purple[1]} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={4} fill="#FFFFFF" stroke={CANDY.purple[1]} strokeWidth={2.5} />
        ))}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, marginTop: 2 }}>
        {data.map((d, i) => (
          <T key={i} size={12} weight={i === n - 1 ? 'heavy' : 'bold'} color={i === n - 1 ? CANDY.purple[1] : t.subtext}>
            {d.dow}
          </T>
        ))}
      </View>
    </View>
  );
}

export default function ProgressScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { totalXP, streakDays, dailyXP, categoryProgress, gameStats } = useProgress();
  const { masteryByStrategy } = useRewardsState();
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const stars = xpToStars(totalXP);
  const anyPractice = totalXP > 0 || gamesPlayed > 0;

  // Last 7 calendar days (oldest → today), keyed the same way progress-context records dailyXP.
  const byDate = new Map(dailyXP.map((d) => [d.date, d.xp]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return { key, xp: byDate.get(key) ?? 0, dow: DOW_FULL[d.getDay()] };
  });
  const weekXP = week.reduce((n, d) => n + d.xp, 0);

  // Week-over-week XP delta for the Total XP chip.
  const last7 = dailyXP.slice(-7).reduce((n, d) => n + d.xp, 0);
  const prev7 = dailyXP.slice(-14, -7).reduce((n, d) => n + d.xp, 0);
  const xpDelta = prev7 > 0 ? Math.round(((last7 - prev7) / prev7) * 100) : last7 > 0 ? 100 : 0;

  // Pins / achievements.
  const pins = getPins({ totalXP, streakDays, stars, gamesPlayed, masteryByStrategy });
  const earnedPins = pins.filter((p) => p.earned);
  const recent = earnedPins.slice(-6).reverse();

  return (
    <Screen
      title="Progress"
      subtitle="See how your brave voice grows over time!"
      right={<Character kind="fin" size={64} action="wave" />}>
      {/* Headline stats */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <StatCard icon="star" color="yellow" value={`${totalXP}`} label="Total XP" chip={xpDelta > 0 ? `↑ ${xpDelta}%` : undefined} />
        <StatCard icon="trophy" color="yellow" value={`${earnedPins.length}`} label="Pins Earned" />
        <StatCard icon="calendar" color="blue" value={`${streakDays}`} label="Day Streak" accent="flame" />
      </View>

      <Section label="Your weekly activity" color="purple">
        <Card padded>
          <WeeklyChart data={week} weekXP={weekXP} />
        </Card>
      </Section>

      <Section label="Your strategy progress" color="teal">
        <Card padded>
          {ORDER.map((k, i) => {
            const score = Math.min(10, Math.round((categoryProgress[k] || 0) * 10));
            const { icon, color } = CATEGORY_ICON[k];
            const tint = CANDY[color][1];
            return (
              <View key={k} style={{ gap: 7, marginTop: i ? 16 : 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: `${tint}22`, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={icon} size={18} color={tint} strokeWidth={2.4} />
                    </View>
                    <T size={16} weight="bold">
                      {CATEGORY_LABELS[k]}
                    </T>
                  </View>
                  <T size={13} weight="heavy" color={t.subtext}>
                    {score} / 10
                  </T>
                </View>
                <ProgressBar value={score * 10} color={tint} />
              </View>
            );
          })}
        </Card>
      </Section>

      <Section label="Recent achievements" color="pink" right={<ViewAll onPress={() => router.push('/pins')} />}>
        {earnedPins.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingVertical: 4, paddingRight: 8 }}>
            {recent.map((p) => (
              <PinBadge key={p.key} pin={p} size={70} />
            ))}
          </ScrollView>
        ) : (
          <Card style={{ padding: 20, alignItems: 'center', gap: 6 }}>
            <Icon name="trophy" size={28} color={CANDY.pink[1]} strokeWidth={2.4} />
            <T size={14} color={t.subtext} style={{ textAlign: 'center' }}>
              Play a game and say your words to earn your first pin!
            </T>
          </Card>
        )}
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

function ViewAll({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel="View all pins" style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <T size={14} weight="heavy" color={CANDY.pink[1]}>
        View All
      </T>
      <Icon name="chevron" size={16} color={CANDY.pink[1]} strokeWidth={3} />
    </Pressable>
  );
}
