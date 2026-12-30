// Home — laid out like the smart-home reference (status card → routine carousel → "Today's
// practice" with filters → card grid → daily-goal dial), dressed for kids: frosted glass over
// drifting color blobs, a candy color per card, Luckiest Guy for scores, and everything playful —
// cards wiggle when hovered and somersault when tapped.

import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

import { Bouncy, Glass, GlassBackground } from '@/components/app/glass';
import { GameBadge } from '@/components/app/game-badge';
import { Character, PLAYFUL_ROUTINE } from '@/components/characters/character';
import { CircleButton, Icon, IconName, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';
import { GAMES } from '@/constants/games';
import { useOnboarding } from '@/contexts/onboarding-context';
import { useStrategy } from '@/contexts/strategy-context';
import { setActiveWords } from '@/lib/game-words';
import { currentStudentCode } from '@/lib/accounts/session';
import { CategoryKey, useProgress } from '@/contexts/progress-context';
import { useRewardsState } from '@/contexts/rewards-context';
import { buildEquippedOutfit } from '@/content/finItems';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const DAILY_GOAL_XP = 30;
const PAD = 40;
const GAP = 20;

const ROUTINES: { key: string; title: string; icon: IconName; color: CandyKey; line: string }[] = [
  {
    key: 'warmup',
    title: 'Warm-up',
    icon: 'sun',
    color: 'yellow',
    line: 'Wiggle your voice awake with three easy words!',
  },
  {
    key: 'breathe',
    title: 'Belly breaths',
    icon: 'heart',
    color: 'pink',
    line: 'Breathe in like a balloon, out like a slide.',
  },
  {
    key: 'story',
    title: 'Story time',
    icon: 'sparkle',
    color: 'purple',
    line: 'Tell Fin a story — slow and steady wins!',
  },
];

type Technique = {
  key: CategoryKey;
  title: string;
  tag: string;
  group: string;
  icon: IconName;
  color: CandyKey;
  blurb: string;
};
const TECHNIQUES: Technique[] = [
  {
    key: 'easy-onset',
    title: 'Easy Onset',
    tag: 'Daily quest',
    group: 'Breathing',
    icon: 'sparkle',
    color: 'purple',
    blurb: 'Gentle starts',
  },
  {
    key: 'stretchy-speech',
    title: 'Stretchy Speech',
    tag: 'New',
    group: 'Smooth',
    icon: 'music',
    color: 'teal',
    blurb: 'Stretch it out',
  },
  {
    key: 'light-contact',
    title: 'Light Contact',
    tag: 'Soft',
    group: 'Smooth',
    icon: 'heart',
    color: 'pink',
    blurb: 'Feather-light lips',
  },
  {
    key: 'slow-speech',
    title: 'Slow Speech',
    tag: 'Calm',
    group: 'Slow & steady',
    icon: 'timer',
    color: 'blue',
    blurb: 'Turtle talking',
  },
  {
    key: 'cancellation',
    title: 'Cancellation',
    tag: 'Brave',
    group: 'Slow & steady',
    icon: 'star',
    color: 'orange',
    blurb: 'Bump, pause, again',
  },
];
const FILTERS: { label: string; color: CandyKey }[] = [
  { label: 'All', color: 'purple' },
  { label: 'Breathing', color: 'pink' },
  { label: 'Smooth', color: 'teal' },
  { label: 'Slow & steady', color: 'blue' },
];

export default function HomeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { username, therapistName } = useOnboarding();
  const { clearLock } = useStrategy();
  // Back at the hub = not in an assigned-homework game anymore, so release the strategy lock and the
  // assigned word list.
  useFocusEffect(
    useCallback(() => {
      clearLock();
      setActiveWords(null);
    }, [clearLock])
  );
  const { streakDays, todayXP, categoryProgress } = useProgress();
  const { equippedFinItemKeys } = useRewardsState();
  const finOutfit = buildEquippedOutfit(equippedFinItemKeys) ?? undefined;
  const [routine, setRoutine] = useState(0);
  const [filter, setFilter] = useState('All');

  const inner = Math.min(width, 1180) - PAD * 2;
  const columns = width > 1000 ? 3 : 2;
  const cardW = (inner - GAP * (columns - 1)) / columns;
  const shown = useMemo(() => TECHNIQUES.filter((x) => filter === 'All' || x.group === filter), [filter]);
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
  // Greet with the name they chose (set on first code sign-in or during onboarding); fall back to
  // their sign-in code, then a friendly default.
  const name = username.trim() || currentStudentCode() || 'Brave Hero';
  // Care-team chat — the student messages their therapist straight from Home.
  const studentCode = currentStudentCode() || '';
  const openChat = () =>
    router.push(
      `/chat/${studentCode}?title=${encodeURIComponent(therapistName || 'My therapist')}&subtitle=${encodeURIComponent('Talk to your care team')}`
    );

  return (
    <View style={[styles.fill, { backgroundColor: t.bg }]}>
      <GlassBackground />
      <SafeAreaView style={styles.fill} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.column}>
            {/* Hero header: greeting, Fin peeking, this week's practice strip */}
            <Animated.View entering={FadeInDown.springify().damping(14)}>
              <LinearGradient
                colors={['#B9AEFF', '#A497FB', '#9DBFFF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hero}>
                <View style={styles.heroTop}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <T size={16} weight="bold" color="#4B3FA8">
                      {today}
                    </T>
                    <T size={38} weight="title" color="#2A2066">
                      Hey, {name}!
                    </T>
                    <T size={17} color="#4B3FA8">
                      {therapistName ? `In ${therapistName}'s class` : 'Ready for a brave day?'}
                    </T>
                  </View>
                  <View style={styles.heroFin}>
                    <WavingFin size={180} routine={PLAYFUL_ROUTINE} outfit={finOutfit} />
                  </View>
                  <View style={styles.heroBell}>
                    <CircleButton
                      icon="bell"
                      label="Notifications"
                      onPress={() => router.push('/profile/settings/notifications')}
                    />
                  </View>
                </View>
                <WeekStrip streak={streakDays} />
              </LinearGradient>
            </Animated.View>

            {/* The main thing to do today: a big Practice button */}
            <Animated.View entering={FadeInDown.delay(30).springify().damping(14)}>
              <PracticeButton onPress={() => router.push('/practice')} />
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(45).springify().damping(14)}>
              <LibraryButton onPress={() => router.push('/library')} />
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(55).springify().damping(14)}>
              <GamesButton onPress={() => router.push('/games')} />
            </Animated.View>

            {/* Message your therapist */}
            {studentCode ? (
              <Animated.View entering={FadeInDown.delay(58).springify().damping(14)}>
                <Bouncy onPress={openChat} accessibilityLabel="Message your therapist">
                  <Glass style={styles.msgCard}>
                    <View style={[styles.msgIcon, { backgroundColor: t.accentSoft }]}>
                      <Icon name="message" size={28} color={t.accent} strokeWidth={2.6} />
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <T size={20} weight="titleSoft">
                        Message {therapistName || 'your therapist'}
                      </T>
                      <T size={14} color={t.subtext}>
                        Ask a question or say hello
                      </T>
                    </View>
                    <Icon name="chevron" size={24} color={t.label} strokeWidth={2.6} />
                  </Glass>
                </Bouncy>
              </Animated.View>
            ) : null}

            {/* Streak (Bruno) + encouragement (Shelly) */}
            <Animated.View entering={FadeInDown.delay(60).springify().damping(14)} style={styles.duo}>
              <Bouncy style={{ flex: 1 }} waitForFlip={false} accessibilityLabel={`${streakDays} day streak`}>
                <Glass style={styles.streakCard}>
                  <View style={styles.fireWrap}>
                    <FireGlow />
                    <Character
                      kind="bear"
                      size={196}
                      routine={
                        streakDays > 0
                          ? ['cheer', 'proud', 'dance', 'celebrate', 'encourage']
                          : ['wave', 'shrug', 'thinking', 'lookAt', 'listening']
                      }
                    />
                  </View>
                  <T size={34} weight="fun" color="#EF4444">
                    {streakDays} {streakDays === 1 ? 'Day' : 'Days'} Streak
                  </T>
                  <T size={15} color={t.subtext}>
                    {streakDays > 0 ? 'Bruno is fired up — keep it going!' : 'Practice today to light the fire!'}
                  </T>
                </Glass>
              </Bouncy>
              <Bouncy style={{ flex: 1.3 }} onPress={() => router.push('/practice')} accessibilityLabel="Keep going">
                <LinearGradient
                  colors={['#FFC24D', '#FF9F1C', '#FF8A3D']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cheer}>
                  <View style={{ flex: 1, gap: 14 }}>
                    <T size={26} weight="title" color="#5A2E00">
                      {todayXP > 0 ? "You're doing great! Keep going!" : "You've got this! Let's start small."}
                    </T>
                    <View style={styles.cheerBtn}>
                      <Icon name="mic" size={18} color="#FFFFFF" strokeWidth={2.4} />
                      <T size={15} weight="heavy" color="#FFFFFF">
                        Practice with Shelly
                      </T>
                    </View>
                  </View>
                  <Character
                    kind="turtle"
                    size={196}
                    routine={['encourage', 'slowSpeech', 'clap', 'cheer', 'lookAt', 'easyOnset', 'proud']}
                  />
                </LinearGradient>
              </Bouncy>
            </Animated.View>

            {/* Routines */}
            <Animated.View entering={FadeInDown.delay(80).springify().damping(14)}>
              <Glass style={styles.routines} tint={CANDY[ROUTINES[routine].color]}>
                <View style={styles.routineRow}>
                  {ROUTINES.map((r, i) => (
                    <Bouncy
                      key={r.key}
                      waitForFlip={false}
                      onPress={() => setRoutine(i)}
                      accessibilityLabel={r.title}
                      accessibilityState={{ selected: i === routine }}>
                      <RoutineButton title={r.title} icon={r.icon} color={r.color} active={i === routine} />
                    </Bouncy>
                  ))}
                </View>
                <View style={styles.finTip}>
                  <WavingFin
                    size={110}
                    pose={routine === 0 ? 'stretchySpeech' : routine === 1 ? 'easyOnset' : 'talking'}
                    outfit={finOutfit}
                  />
                  <Animated.View key={routine} entering={FadeInDown.duration(220)} style={{ flex: 1 }}>
                    <Glass radius={22} style={styles.tipBubble}>
                      <T size={18} weight="bold">
                        {ROUTINES[routine].line}
                      </T>
                    </Glass>
                  </Animated.View>
                </View>
                <View style={styles.dots}>
                  {ROUTINES.map((r, i) => (
                    <View
                      key={r.key}
                      style={[
                        styles.dot,
                        { backgroundColor: i === routine ? CANDY[r.color][1] : t.track, width: i === routine ? 26 : 9 },
                      ]}
                    />
                  ))}
                </View>
              </Glass>
            </Animated.View>

            {/* Today's practice */}
            <Animated.View entering={FadeInDown.delay(160).springify().damping(14)} style={styles.sectionHead}>
              <View style={styles.titleRow}>
                <T size={28} weight="title">
                  Today&apos;s practice
                </T>
                <LinearGradient colors={CANDY.pink} style={styles.badge}>
                  <T size={15} weight="fun" color="#FFFFFF">
                    {String(TECHNIQUES.length).padStart(2, '0')}
                  </T>
                </LinearGradient>
              </View>
              <Bouncy onPress={() => router.push('/practice')} accessibilityLabel="View all">
                <View style={styles.viewAll}>
                  <T size={16} weight="heavy" color={t.accent}>
                    View all
                  </T>
                  <Icon name="chevron" size={18} color={t.accent} strokeWidth={2.6} />
                </View>
              </Bouncy>
            </Animated.View>
            <Animated.View entering={FadeInDown.delay(220).springify().damping(14)} style={styles.filters}>
              {FILTERS.map((f) => {
                const on = f.label === filter;
                return (
                  <Bouncy
                    key={f.label}
                    waitForFlip={false}
                    onPress={() => setFilter(f.label)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={f.label}>
                    {on ? (
                      <LinearGradient
                        colors={CANDY[f.color]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.filter}>
                        <T size={16} weight="heavy" color="#FFFFFF">
                          {f.label}
                        </T>
                      </LinearGradient>
                    ) : (
                      <Glass radius={999} style={styles.filter}>
                        <T size={16} weight="bold" color={t.subtext}>
                          {f.label}
                        </T>
                      </Glass>
                    )}
                  </Bouncy>
                );
              })}
            </Animated.View>

            <View style={styles.grid}>
              {shown.map((x, i) => (
                <Animated.View
                  key={x.key}
                  entering={FadeInDown.delay(280 + i * 70)
                    .springify()
                    .damping(13)}
                  style={{ width: cardW }}>
                  <Bouncy
                    onPress={() => router.push('/practice')}
                    accessibilityLabel={`${x.title}. ${categoryProgress[x.key] ?? 0} stars`}>
                    <PracticeCard tech={x} featured={i === 0} stars={categoryProgress[x.key] ?? 0} />
                  </Bouncy>
                </Animated.View>
              ))}
            </View>

            {/* Daily goal */}
            <Animated.View entering={FadeInDown.delay(500).springify().damping(14)}>
              <Glass style={styles.goal} tint={CANDY.yellow}>
                <GoalDial xp={todayXP} goal={DAILY_GOAL_XP} />
                <View style={{ flex: 1, gap: 8 }}>
                  <T size={15} weight="heavy" color={t.subtext}>
                    DAILY GOAL
                  </T>
                  <T size={40} weight="fun" color="#F59E0B">
                    {Math.min(todayXP, DAILY_GOAL_XP)} / {DAILY_GOAL_XP} stars
                  </T>
                  <T size={17} color={t.subtext}>
                    {todayXP >= DAILY_GOAL_XP
                      ? 'Goal smashed! Fin is doing a happy dance.'
                      : 'Play a game to fill the ring — every word counts!'}
                  </T>
                </View>
                <WavingFin
                  size={170}
                  routine={
                    todayXP >= DAILY_GOAL_XP
                      ? ['dance', 'celebrate', 'cheer']
                      : ['idle', 'lookAt', 'thinking', 'sleepy', 'encourage']
                  }
                  outfit={finOutfit}
                />
              </Glass>
            </Animated.View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function WeekStrip({ streak }: { streak: number }) {
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const today = new Date().getDay();
  return (
    <View style={styles.week}>
      {days.map((d, i) => {
        const isToday = i === today;
        const done = i < today && today - i <= streak;
        return (
          <View key={i} style={styles.weekDay}>
            <T size={13} weight="bold" color="#4B3FA8">
              {d}
            </T>
            <View style={[styles.weekDot, isToday && styles.weekToday, done && styles.weekDone]}>
              {done ? (
                <Icon name="check" size={18} color="#6C5CE7" strokeWidth={3} />
              ) : (
                <T size={16} weight="fun" color={isToday ? '#6C5CE7' : '#5A4FC2'}>
                  {new Date(Date.now() - (today - i) * 86_400_000).getDate()}
                </T>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Flickering flame glow behind Bruno on the streak card. */
function FireGlow() {
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [f]);
  const outer = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.06 * f.value }],
    opacity: 0.55 + 0.25 * f.value,
  }));
  const inner = useAnimatedStyle(() => ({ transform: [{ scaleY: 1.04 - 0.06 * f.value }] }));
  return (
    <>
      <Animated.View style={[styles.fireOuter, outer]} />
      <Animated.View style={[styles.fireInner, inner]} />
    </>
  );
}

function RoutineButton({
  title,
  icon,
  color,
  active,
}: {
  title: string;
  icon: IconName;
  color: CandyKey;
  active: boolean;
}) {
  const t = useAppTheme();
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = active
      ? withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0, { duration: 900 })), -1)
      : withTiming(0);
  }, [active, pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.45 * pulse.value, transform: [{ scale: 1 + 0.2 * pulse.value }] }));
  return (
    <View style={styles.routine}>
      <View style={styles.routineCircleWrap}>
        <Animated.View style={[styles.routineRing, { backgroundColor: CANDY[color][1] }, ring]} />
        {active ? (
          <LinearGradient
            colors={CANDY[color]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.routineCircle}>
            <Icon name={icon} size={38} color="#FFFFFF" strokeWidth={2.4} />
          </LinearGradient>
        ) : (
          <Glass radius={46} style={styles.routineCircle}>
            <Icon name={icon} size={38} color={CANDY[color][1]} strokeWidth={2.4} />
          </Glass>
        )}
      </View>
      <T size={18} weight={active ? 'title' : 'bold'} color={active ? t.text : t.subtext}>
        {title}
      </T>
    </View>
  );
}

function PracticeCard({ tech, featured, stars }: { tech: Technique; featured: boolean; stars: number }) {
  const t = useAppTheme();
  const fill = useSharedValue(0);
  const level = Math.min(1, stars / 10);
  const c = CANDY[tech.color];
  useEffect(() => {
    fill.value = withDelay(500, withTiming(Math.max(0.06, level), { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [level, fill]);
  const bar = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  const ink = featured ? '#FFFFFF' : t.text;
  const sub = featured ? 'rgba(255,255,255,0.85)' : t.subtext;

  const content = (
    <>
      <View style={styles.practiceTop}>
        {featured ? (
          <View style={[styles.practiceIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
            <Icon name={tech.icon} size={26} color="#FFFFFF" strokeWidth={2.4} />
          </View>
        ) : (
          <LinearGradient colors={c} style={styles.practiceIcon}>
            <Icon name={tech.icon} size={26} color="#FFFFFF" strokeWidth={2.4} />
          </LinearGradient>
        )}
        <View style={[styles.tag, { backgroundColor: featured ? 'rgba(255,255,255,0.25)' : `${c[1]}22` }]}>
          <T size={13} weight="heavy" color={featured ? '#FFFFFF' : c[1]}>
            {tech.tag}
          </T>
        </View>
      </View>
      <T size={24} weight="title" color={ink} style={{ marginTop: 18 }}>
        {tech.title}
      </T>
      <T size={15} color={sub}>
        {tech.blurb}
      </T>
      <View style={styles.starRow}>
        <T size={40} weight="fun" color={featured ? '#FFFFFF' : c[1]}>
          {String(stars).padStart(3, '0')}
        </T>
        <T size={15} weight="heavy" color={sub}>
          stars
        </T>
      </View>
      {featured ? (
        <View style={styles.pips}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Icon
              key={i}
              name="star"
              size={22}
              color={i < Math.round(level * 5) ? '#FFE066' : 'rgba(255,255,255,0.35)'}
            />
          ))}
        </View>
      ) : (
        <View style={[styles.meter, { backgroundColor: t.track }]}>
          <Animated.View style={[styles.meterFill, bar]}>
            <LinearGradient colors={c} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </View>
      )}
    </>
  );

  return featured ? (
    <LinearGradient
      colors={c}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.practice, { borderRadius: t.radius }, styles.featuredShadow, { shadowColor: c[1] }]}>
      {content}
    </LinearGradient>
  ) : (
    <Glass style={styles.practice} tint={c}>
      {content}
    </Glass>
  );
}

function GoalDial({ xp, goal }: { xp: number; goal: number }) {
  const t = useAppTheme();
  const size = 190;
  const r = 78;
  const c = 2 * Math.PI * r;
  const arc = 0.75;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(600, withTiming(Math.min(1, xp / goal), { duration: 1200, easing: Easing.out(Easing.cubic) }));
  }, [xp, goal, p]);
  const progress = useAnimatedProps(() => ({ strokeDasharray: [c * arc * Math.max(0.02, p.value), c] }));
  const knob = useAnimatedStyle(() => {
    const a = ((135 + 270 * Math.max(0.02, p.value)) * Math.PI) / 180;
    return { transform: [{ translateX: Math.cos(a) * r }, { translateY: Math.sin(a) * r }] };
  });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="goal" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={CANDY.yellow[0]} />
            <Stop offset="1" stopColor={CANDY.orange[1]} />
          </SvgGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={t.track}
          strokeWidth={16}
          fill="none"
          strokeDasharray={[c * arc, c]}
          strokeLinecap="round"
          rotation={135}
          origin={`${size / 2}, ${size / 2}`}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#goal)"
          strokeWidth={16}
          fill="none"
          strokeLinecap="round"
          rotation={135}
          origin={`${size / 2}, ${size / 2}`}
          animatedProps={progress}
        />
      </Svg>
      <Animated.View style={[styles.knob, knob]} />
      <Glass radius={58} style={styles.dialFace}>
        <Icon name="star" size={26} color="#FFC21A" />
        <T size={30} weight="fun" color="#F59E0B">
          {Math.round((Math.min(xp, goal) / goal) * 100)}%
        </T>
      </Glass>
    </View>
  );
}

/** Brand blue with a coral mic — the one button a kid should find first. */
function PracticeButton({ onPress }: { onPress: () => void }) {
  return (
    <Bouncy onPress={onPress} accessibilityLabel="Practice">
      <LinearGradient
        colors={['#2A86C4', '#1A6FA8', '#155C8C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bigPractice}>
        <View style={styles.bigPracticeMic}>
          <Icon name="mic" size={40} color="#FFFFFF" strokeWidth={2.6} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={40} weight="title" color="#FFFFFF">
            Practice
          </T>
          <T size={18} color="#D6ECFA">
            Say your words with Fin — every try counts!
          </T>
        </View>
        <View style={styles.bigPracticeGo}>
          <T size={20} weight="heavy" color="#1A6FA8">
            Let&apos;s go
          </T>
          <Icon name="chevron" size={22} color="#E8724A" strokeWidth={3} />
        </View>
      </LinearGradient>
    </Bouncy>
  );
}

/** Right under Practice: the 5 strategies, A–Z. */
function LibraryButton({ onPress }: { onPress: () => void }) {
  const t = useAppTheme();
  return (
    <Bouncy onPress={onPress} accessibilityLabel="Library">
      <Glass style={styles.library} tint={CANDY.teal}>
        <LinearGradient colors={CANDY.teal} style={styles.libraryIcon}>
          <Icon name="book" size={34} color="#FFFFFF" strokeWidth={2.4} />
        </LinearGradient>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={30} weight="title">
            Library
          </T>
          <T size={16} color={t.subtext}>
            Learn the 5 strategies, A to Z — and heart your favorites
          </T>
        </View>
        <View style={styles.libraryLetters}>
          {['C', 'E', 'L', 'S', 'S'].map((l, i) => (
            <View key={i} style={[styles.libraryLetter, { backgroundColor: Object.values(CANDY)[i][1] }]}>
              <T size={18} weight="fun" color="#FFFFFF">
                {l}
              </T>
            </View>
          ))}
        </View>
        <Icon name="chevron" size={24} color={t.label} strokeWidth={2.6} />
      </Glass>
    </Bouncy>
  );
}

/** Under Library: the game list with Fin's outfits and badges. */
function GamesButton({ onPress }: { onPress: () => void }) {
  const t = useAppTheme();
  return (
    <Bouncy onPress={onPress} accessibilityLabel="Games">
      <Glass style={styles.library} tint={CANDY.purple}>
        <LinearGradient colors={CANDY.purple} style={styles.libraryIcon}>
          <Icon name="games" size={34} color="#FFFFFF" strokeWidth={2.4} />
        </LinearGradient>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={30} weight="title">
            Games
          </T>
          <T size={16} color={t.subtext}>
            {GAMES.length} voice games — play the ready ones and peek at Fin&apos;s outfits and badges
          </T>
        </View>
        <View style={styles.gamesBadges}>
          {GAMES.slice(0, 4).map((g) => (
            <GameBadge key={g.id} badge={g.badge} id={`home-${g.id}`} size={44} />
          ))}
        </View>
        <Icon name="chevron" size={24} color={t.label} strokeWidth={2.6} />
      </Glass>
    </Bouncy>
  );
}

const styles = StyleSheet.create({
  gamesBadges: { flexDirection: 'row', gap: 2 },
  library: {
    minHeight: 100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 26,
    paddingVertical: 16,
  },
  libraryIcon: { width: 68, height: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  libraryLetters: { flexDirection: 'row', gap: 6 },
  libraryLetter: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bigPractice: {
    minHeight: 128,
    borderRadius: 32,
    paddingHorizontal: 28,
    paddingVertical: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
    shadowColor: '#1A6FA8',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  bigPracticeMic: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#E8724A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  bigPracticeGo: {
    minHeight: 64,
    paddingHorizontal: 26,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fill: { flex: 1 },
  scroll: { paddingBottom: 170 },
  column: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: PAD, paddingTop: 16, gap: GAP + 4 },
  hero: { borderRadius: 32, padding: 28, gap: 22, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  heroFin: { marginRight: 40, marginVertical: -20 },
  heroBell: { position: 'absolute', right: -6, top: -6 },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  weekDay: { alignItems: 'center', gap: 8 },
  weekDot: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  weekToday: { backgroundColor: '#FFFFFF' },
  weekDone: { backgroundColor: '#C9F2E4' },
  duo: { flexDirection: 'row', gap: GAP },
  msgCard: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 24 },
  msgIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  streakCard: { alignItems: 'center', padding: 22, gap: 4, height: 320 },
  fireWrap: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  fireOuter: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#FFB4B4' },
  fireInner: {
    position: 'absolute',
    width: 130,
    height: 150,
    borderRadius: 70,
    backgroundColor: '#FF8FA3',
    bottom: 14,
  },
  cheer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 28,
    paddingLeft: 26,
    paddingRight: 10,
    height: 320,
    overflow: 'hidden',
  },
  cheerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#1C1A33',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  routines: { gap: 20, padding: 26 },
  routineRow: { flexDirection: 'row', justifyContent: 'space-around' },
  routine: { alignItems: 'center', gap: 12 },
  routineCircleWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  routineRing: { position: 'absolute', width: 96, height: 96, borderRadius: 48 },
  routineCircle: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center' },
  finTip: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tipBubble: { paddingHorizontal: 20, paddingVertical: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7 },
  dot: { height: 9, borderRadius: 5 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { borderRadius: 10, paddingHorizontal: 10, paddingTop: 4, paddingBottom: 1 },
  viewAll: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  filters: { flexDirection: 'row', gap: 12 },
  filter: { borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  practice: { padding: 22, minHeight: 270 },
  featuredShadow: { shadowOpacity: 0.35, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  practiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  practiceIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  tag: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  starRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 14 },
  pips: { flexDirection: 'row', gap: 6, marginTop: 14 },
  meter: { height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 16 },
  meterFill: { height: '100%', borderRadius: 7, overflow: 'hidden' },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 28, padding: 26 },
  knob: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: '#FDBA74',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  dialFace: { width: 116, height: 116, alignItems: 'center', justifyContent: 'center' },
});
