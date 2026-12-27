// Progress — faithful reproduction of the design mockup (marketing/mockups/progress-ipad.html):
// pastel background, a big suit-Fin with a growth chart behind the header, three stat cards, a
// two-column Weekly Activity chart + Strategy Progress, and a Recent Achievements card. All values
// are real (progress/rewards contexts); the layout goes two-column on wide screens, stacked on phones.

import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';

import { PinBadge } from '@/components/app/pin-badge';
import { CATEGORY_LABELS, CategoryKey, useProgress, xpToStars } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { getPins } from '@/content/pins';

const C = {
  bg: '#F3F1FC', lav: '#DCD3FC', mint: '#BDF2E9', pink: '#F8D8EB', paleblue: '#D8E9FF', softlav: '#EAE3FF',
  purple: '#9560F5', dpurple: '#7143D5', navy: '#24234E', sub: '#77758F',
  blue: '#4098ED', mintg: '#36CBA5', hpink: '#EE75B6', orange: '#FF9D52', gold: '#FFC84A', track: '#E4E3F1',
};
const F = { black: 'Nunito_900Black', x: 'Nunito_800ExtraBold', b: 'Nunito_700Bold', sb: 'Nunito_600SemiBold' };
const shadow = { shadowColor: '#4B4182', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 };

function Txt({ f = F.b, s = 15, c = C.navy, style, children, numberOfLines }: any) {
  return <Text numberOfLines={numberOfLines} style={[{ fontFamily: f, fontSize: s, color: c }, style]}>{children}</Text>;
}

/* ---- strategy visuals (real categories mapped to the mockup's icon + color) ---- */
const STRAT: Record<CategoryKey, { chip: string; grad: [string, string]; icon: (c: string) => React.ReactNode }> = {
  'easy-onset': {
    chip: '#DCEBFC', grad: ['#7FC0FF', '#3B82E8'],
    icon: (c) => (<><Path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-4 4v-4H6a2 2 0 0 1-2-2z" fill={c} /><Circle cx="9" cy="9.5" r="1.4" fill="#fff" /><Circle cx="13" cy="9.5" r="1.4" fill="#fff" /><Circle cx="17" cy="9.5" r="1.4" fill="#fff" /></>),
  },
  'stretchy-speech': {
    chip: '#FCE7D6', grad: ['#FFC48A', '#FF9D52'],
    icon: (c) => (<><Path d="M4 11c3-3 5 1 8 1s5-4 8-1c-1 4-4 7-8 7s-7-3-8-7z" fill={c} /><Path d="M6 10c2 2 4 2 6 2s4 0 6-2" stroke="#E07A2E" strokeWidth={1.4} fill="none" /></>),
  },
  'slow-speech': {
    chip: '#D3F4EC', grad: ['#7DE6CB', '#36CBA5'],
    icon: (c) => (<G fill="none" stroke={c} strokeWidth={2.2} strokeLinecap="round"><Circle cx="12" cy="13" r="8" /><Path d="M12 13V8.5M12 5V2.5M9.5 2.5h5" /></G>),
  },
  'light-contact': {
    chip: '#FADCEC', grad: ['#F7A6D2', '#EE75B6'],
    icon: (c) => <Path d="M12 21s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.4-7 10-7 10z" fill={c} />,
  },
  cancellation: {
    chip: '#E9E1FD', grad: ['#B693FF', '#7C4FE0'],
    icon: (c) => <Path d="M12 2l2.2 5.2 5.6.5-4.3 3.7 1.3 5.5L12 19.6 7.2 22.4l1.3-5.5L4.2 13.2l5.6-.5z" fill={c} />,
  },
};
const ORDER: CategoryKey[] = ['easy-onset', 'stretchy-speech', 'slow-speech', 'light-contact', 'cancellation'];
const STRAT_TINT: Record<CategoryKey, string> = { 'easy-onset': C.blue, 'stretchy-speech': C.orange, 'slow-speech': C.mintg, 'light-contact': C.hpink, cancellation: C.purple };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Card({ children, style }: any) {
  return <View style={[{ backgroundColor: 'rgba(255,255,255,0.93)', borderWidth: 2, borderColor: '#fff', borderRadius: 28, padding: 22 }, shadow, style]}>{children}</View>;
}
function Pill({ children }: any) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(149,96,245,0.12)', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 }}>
      <Svg width={13} height={13} viewBox="0 0 24 24"><Path d="M12 4l6 7h-4v9h-4v-9H6z" fill={C.dpurple} /></Svg>
      <Txt f={F.x} s={15} c={C.dpurple}>{children}</Txt>
    </View>
  );
}

function StatCard({ icon, num, lab, right, wide }: { icon: React.ReactNode; num: string; lab: string; right?: React.ReactNode; wide: boolean }) {
  return (
    <Card style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: wide ? 16 : 10, paddingVertical: wide ? 22 : 16, paddingHorizontal: wide ? 24 : 14 }}>
      <Svg width={wide ? 58 : 40} height={wide ? 58 : 40} viewBox="0 0 64 64">{icon}</Svg>
      <View style={{ flex: 1 }}>
        <Txt f={F.black} s={wide ? 36 : 26} c={C.navy}>{num}</Txt>
        <Txt f={F.b} s={wide ? 15 : 12} c={C.sub} style={{ marginTop: 3 }}>{lab}</Txt>
      </View>
      {right}
    </Card>
  );
}

function WeeklyChart({ data, weekXP, wide }: { data: { dow: string; xp: number }[]; weekXP: number; wide: boolean }) {
  const W = 700, H = 320, L = 40, R = 660, TOP = 40, BASE = 290;
  const max = Math.max(1, ...data.map((d) => d.xp));
  const n = data.length;
  const px = (i: number) => L + (i * (R - L)) / (n - 1);
  const py = (v: number) => TOP + (1 - v / max) * (BASE - TOP);
  const pts = data.map((d, i) => ({ x: px(i), y: py(d.xp) }));
  // smooth-ish cubic through points
  let line = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i++) {
    const p0 = pts[i - 1], p1 = pts[i];
    const cx = (p0.x + p1.x) / 2;
    line += ` C${cx} ${p0.y} ${cx} ${p1.y} ${p1.x} ${p1.y}`;
  }
  const area = `${line} L${pts[n - 1].x} ${BASE} L${pts[0].x} ${BASE} Z`;
  return (
    <View>
      <View style={{ position: 'absolute', right: 2, top: 0, zIndex: 3, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 2, borderColor: '#F0ECFB', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, ...shadow }}>
        <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M12 2l2.9 6.3L22 9.2l-5 4.9 1.2 7L12 17.8 5.8 21l1.2-7-5-4.9 7.1-.9z" fill={C.gold} /></Svg>
        <Txt f={F.black} s={18}>{weekXP} XP</Txt>
      </View>
      <Svg width="100%" height={wide ? 300 : 210} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ marginTop: 10 }}>
        <Defs>
          <SvgGrad id="cf" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.purple} stopOpacity={0.28} /><Stop offset="1" stopColor={C.purple} stopOpacity={0} /></SvgGrad>
        </Defs>
        <G stroke="#EFECFA" strokeWidth={2}>
          <Line x1={20} y1={60} x2={680} y2={60} /><Line x1={20} y1={140} x2={680} y2={140} /><Line x1={20} y1={220} x2={680} y2={220} /><Line x1={20} y1={290} x2={680} y2={290} />
        </G>
        <Path d={area} fill="url(#cf)" />
        <Path d={line} fill="none" stroke={C.purple} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        <G fill="#fff" stroke={C.purple} strokeWidth={5}>
          {pts.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={9} />)}
        </G>
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, marginTop: 6 }}>
        {data.map((d, i) => <Txt key={i} f={F.b} s={13} c={C.sub}>{d.dow}</Txt>)}
      </View>
    </View>
  );
}

function CardHead({ children, right, icon }: { children: string; right?: React.ReactNode; icon: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
      <Svg width={30} height={30} viewBox="0 0 24 24">{icon}</Svg>
      <Txt f={F.x} s={22}>{children}</Txt>
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

export default function ProgressScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 820;
  const { totalXP, streakDays, dailyXP, categoryProgress, strategyAttempts, gameStats } = useProgress();
  const { masteryByStrategy } = useRewardsState();
  const gamesPlayed = Object.values(gameStats).reduce((n, g) => n + g.plays, 0);
  const stars = xpToStars(totalXP);
  const attemptsTotal = Object.values(strategyAttempts).reduce((n, v) => n + v, 0);
  const distinctGames = Object.keys(gameStats).length;
  const perfectGames = Object.values(gameStats).filter((g) => g.bestStars >= 3).length;
  const daysPracticed = dailyXP.length;

  const byDate = new Map(dailyXP.map((d) => [d.date, d.xp]));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { xp: byDate.get(d.toISOString().slice(0, 10)) ?? 0, dow: DOW[d.getDay()] };
  });
  const weekXP = week.reduce((n, d) => n + d.xp, 0);
  const last7 = dailyXP.slice(-7).reduce((n, d) => n + d.xp, 0);
  const prev7 = dailyXP.slice(-14, -7).reduce((n, d) => n + d.xp, 0);
  const xpDelta = prev7 > 0 ? Math.round(((last7 - prev7) / prev7) * 100) : last7 > 0 ? 100 : 0;

  const pins = getPins({ totalXP, streakDays, stars, gamesPlayed, masteryByStrategy, attemptsTotal, distinctGames, perfectGames, daysPracticed });
  const earnedPins = pins.filter((p) => p.earned);
  const recent = earnedPins.slice(-6).reverse();

  const finH = wide ? 196 : 118;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* pastel blobs */}
      <View style={[styles.blob, { width: 520, height: 520, backgroundColor: C.lav, opacity: 0.55, left: -160, top: -180 }]} />
      <View style={[styles.blob, { width: 480, height: 480, backgroundColor: C.mint, opacity: 0.5, right: -150, top: -150 }]} />
      <View style={[styles.blob, { width: 520, height: 520, backgroundColor: C.pink, opacity: 0.5, left: -160, bottom: -180 }]} />
      <View style={[styles.blob, { width: 480, height: 480, backgroundColor: C.paleblue, opacity: 0.55, right: -150, bottom: -160 }]} />

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: wide ? 32 : 18, paddingTop: 10, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
          {/* HEADER */}
          <View style={{ minHeight: finH + 6, justifyContent: 'center' }}>
            <View style={{ paddingRight: wide ? 300 : 130 }}>
              <Txt f={F.black} s={wide ? 46 : 34} c={C.navy}>Progress</Txt>
              <Txt f={F.b} s={wide ? 17 : 14} c={C.navy} style={{ opacity: 0.75, marginTop: 6 }}>See how your brave voice grows over time!</Txt>
            </View>
            {/* growth chart + sparkles + suit Fin */}
            <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: wide ? -22 : -6, height: finH + 24, width: wide ? 320 : 180, alignItems: 'flex-end', justifyContent: 'flex-start' }}>
              <Svg width={wide ? 200 : 130} height={wide ? 130 : 86} viewBox="0 0 250 150" style={{ position: 'absolute', right: 0, top: wide ? 54 : 34, opacity: 0.5 }}>
                <Rect x={150} y={90} width={22} height={55} rx={6} fill="#BFDDFB" />
                <Rect x={182} y={66} width={22} height={79} rx={6} fill="#A9D0F8" />
                <Rect x={214} y={40} width={22} height={105} rx={6} fill="#8FC2F5" />
                <Path d="M150 96 L182 74 L214 50 L240 24" fill="none" stroke="#5AA7F0" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                <Path d="M240 24 l-16 2 M240 24 l-2 16" stroke="#5AA7F0" strokeWidth={6} strokeLinecap="round" />
              </Svg>
              <Image source={require('@/assets/images/fin-suit.png')} resizeMode="contain" style={{ position: 'absolute', right: wide ? 120 : 8, top: 0, height: finH, width: finH }} />
            </View>
          </View>

          {/* STAT CARDS */}
          <View style={{ flexDirection: 'row', gap: wide ? 20 : 10, marginTop: wide ? 22 : 14 }}>
            <StatCard wide={wide} lab="Total XP" num={`${totalXP}`}
              icon={<Path d="M32 6l7.5 15.2L56 23.5 44 35.2 46.8 52 32 44 17.2 52 20 35.2 8 23.5l16.5-2.3z" fill={C.gold} stroke="#E8930E" strokeWidth={2} />}
              right={xpDelta > 0 ? <Pill>+{xpDelta}%</Pill> : undefined} />
            <StatCard wide={wide} lab="Badges Earned" num={`${earnedPins.length}`}
              icon={<><Path d="M20 10h24v10a12 12 0 0 1-24 0z" fill={C.gold} stroke="#E8930E" strokeWidth={2} /><Path d="M20 14h-7v3a8 8 0 0 0 8 8M44 14h7v3a8 8 0 0 1-8 8" fill="none" stroke="#E8930E" strokeWidth={3} /><Rect x={22} y={48} width={20} height={6} rx={2} fill={C.gold} stroke="#E8930E" strokeWidth={2} /></>} />
            <StatCard wide={wide} lab="Days Streak" num={`${streakDays}`}
              icon={<><Rect x={10} y={14} width={44} height={40} rx={8} fill="#5AA7F0" stroke="#2F6FD0" strokeWidth={2} /><Rect x={10} y={14} width={44} height={12} rx={8} fill="#2F6FD0" /><G fill="#fff"><Rect x={18} y={32} width={7} height={7} rx={2} /><Rect x={29} y={32} width={7} height={7} rx={2} /><Rect x={40} y={32} width={7} height={7} rx={2} /><Rect x={18} y={43} width={7} height={7} rx={2} /></G></>}
              right={<Svg width={wide ? 40 : 30} height={wide ? 40 : 30} viewBox="0 0 24 24"><Path d="M12 2c3 4 1 6 3 8 1-1 1-2 1-3 2 2 3 5 3 8a7 7 0 1 1-14 0c0-3 2-6 4-8 0 2 1 3 2 3 1-2-2-4-2-8z" fill={C.orange} /></Svg>} />
          </View>

          {/* TWO COLUMN */}
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 20 : 16, marginTop: wide ? 22 : 16 }}>
            <Card style={{ flex: wide ? 55 : undefined }}>
              <CardHead icon={<><Rect x={3} y={12} width={4} height={8} rx={1.5} fill="#B693FF" /><Rect x={10} y={7} width={4} height={13} rx={1.5} fill={C.purple} /><Rect x={17} y={3} width={4} height={17} rx={1.5} fill="#7C4FE0" /></>}>Your Weekly Activity</CardHead>
              <WeeklyChart data={week} weekXP={weekXP} wide={wide} />
            </Card>
            <Card style={{ flex: wide ? 45 : undefined }}>
              <CardHead icon={<><Circle cx={12} cy={12} r={9} fill="none" stroke={C.purple} strokeWidth={2.4} /><Circle cx={12} cy={12} r={5} fill="none" stroke={C.purple} strokeWidth={2.4} /><Circle cx={12} cy={12} r={1.6} fill={C.purple} /></>}>Your Strategy Progress</CardHead>
              {ORDER.map((k, i) => {
                const score = Math.min(10, Math.round((categoryProgress[k] || 0) * 10));
                const s = STRAT[k];
                return (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: i === 0 ? 12 : 16 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: s.chip, alignItems: 'center', justifyContent: 'center' }}>
                      <Svg width={24} height={24} viewBox="0 0 24 24">{s.icon(STRAT_TINT[k])}</Svg>
                    </View>
                    <Txt f={F.x} s={16} style={{ width: wide ? 130 : 108 }} numberOfLines={1}>{CATEGORY_LABELS[k]}</Txt>
                    <View style={{ flex: 1, height: 15, borderRadius: 999, backgroundColor: C.track, overflow: 'hidden' }}>
                      <LinearGradient colors={s.grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${score * 10}%`, height: '100%', borderRadius: 999 }} />
                    </View>
                    <Txt f={F.x} s={16} style={{ width: 52, textAlign: 'right' }}>{score} / 10</Txt>
                  </View>
                );
              })}
            </Card>
          </View>

          {/* ACHIEVEMENTS */}
          <Card style={{ marginTop: wide ? 22 : 16 }}>
            <CardHead
              icon={<><Circle cx={12} cy={9} r={6} fill={C.purple} /><Path d="M9 14l-2 7 5-3 5 3-2-7" fill={C.purple} /><Circle cx={12} cy={9} r={2.6} fill="#fff" /></>}
              right={<Pressable onPress={() => router.push('/pins')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 2, borderColor: '#EFE9FB', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, ...shadow }}>
                <Txt f={F.x} s={15} c={C.dpurple}>View All</Txt>
                <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M9 6l6 6-6 6" fill="none" stroke={C.dpurple} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>
              </Pressable>}>
              Recent Achievements
            </CardHead>
            {earnedPins.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: wide ? 10 : 14, paddingVertical: 8, paddingHorizontal: 4 }}>
                {recent.map((p) => (
                  <View key={p.key} style={{ alignItems: 'center', gap: 10, width: wide ? 150 : 100 }}>
                    <PinBadge pin={p} size={wide ? 96 : 76} showLabel={false} />
                    <Txt f={F.x} s={wide ? 16 : 13} style={{ textAlign: 'center' }} numberOfLines={1}>{p.label}</Txt>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <View style={{ alignItems: 'center', gap: 8, paddingVertical: 18 }}>
                <Svg width={30} height={30} viewBox="0 0 24 24"><Path d="M12 2l2.9 6.3L22 9.2l-5 4.9 1.2 7L12 17.8 5.8 21l1.2-7-5-4.9 7.1-.9z" fill={C.gold} /></Svg>
                <Txt f={F.b} s={14} c={C.sub} style={{ textAlign: 'center' }}>Play a game and say your words to earn your first badge!</Txt>
              </View>
            )}
          </Card>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999 },
});
