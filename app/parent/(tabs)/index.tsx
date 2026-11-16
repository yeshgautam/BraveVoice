// Parent Home — the child at a glance: profile + streak, this week's numbers, today's homework
// (with a "remind to practice" nudge) and the week's practice calendar.

import { useRouter } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Bouncy } from '@/components/app/glass';
import { Avatar, BigButton, BRAND, CORAL, HomeworkRow, Label, Pill, StatTile } from '@/components/app/grownup';
import { Card, CircleButton, Icon, IconName, Screen, T } from '@/components/app/ui';
import { WavingFin } from '@/components/onboarding/waving-fin';
import { CandyKey, useAppTheme } from '@/constants/app-theme';
import { CHILD, PARENT_NAME, SUMMARY_CARDS, TODAYS_HOMEWORK, WEEKLY_CALENDAR } from '@/constants/parent-data';
import { useOnboarding } from '@/contexts/onboarding-context';
import { getSession } from '@/lib/accounts/session';
import { listStudentsForParent } from '@/lib/accounts/store';

const SUMMARY_LOOK: Record<string, { icon: IconName; color: CandyKey }> = {
  fluency: { icon: 'chart', color: 'blue' },
  streak: { icon: 'flame', color: 'orange' },
  xp: { icon: 'star', color: 'yellow' },
  homework: { icon: 'clipboard', color: 'green' },
};

export default function ParentHomeScreen() {
  const t = useAppTheme();
  const router = useRouter();
  const { resetOnboarding } = useOnboarding();
  const done = TODAYS_HOMEWORK.filter((h) => h.completed).length;
  const session = getSession();
  const account = session?.role === 'parent' ? session.account : null;
  const childName = (account ? listStudentsForParent(account.id)[0]?.name : null) ?? CHILD.name;

  return (
    <Screen
      title={`Hi, ${PARENT_NAME}`}
      subtitle={`Here's how ${childName} is doing this week.`}
      right={
        <CircleButton
          icon="bell"
          label="Notifications"
          onPress={() => Alert.alert('Notifications', 'No new notifications right now.')}
        />
      }>
      {/* Child card */}
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card style={styles.child} tint="blue">
          <Avatar initials={CHILD.initials} size={92} color="blue" />
          <View style={{ flex: 1, gap: 6 }}>
            <T size={34} weight="title">
              {childName}
            </T>
            <T size={16} color={t.subtext}>
              {CHILD.mode} · Age {CHILD.age}
            </T>
            <View style={styles.row}>
              <View style={styles.streak}>
                <Icon name="flame" size={16} color="#FFFFFF" fill />
                <T size={14} weight="heavy" color="#FFFFFF">
                  {CHILD.streakDays} Day Streak
                </T>
              </View>
              <T size={14} color={t.subtext}>
                {CHILD.lastActiveLabel}
              </T>
            </View>
            <View style={{ alignSelf: 'flex-start', marginTop: 6 }}>
              <BigButton label="View Full Progress" icon="chart" onPress={() => router.push('/parent/progress')} />
            </View>
          </View>
          <WavingFin size={190} routine={['wave', 'proud', 'cheer', 'lookAt']} />
        </Card>
      </Animated.View>

      {/* This week's numbers */}
      <Animated.View entering={FadeInDown.delay(60).springify().damping(14)} style={styles.stats}>
        {SUMMARY_CARDS.map((c) => (
          <StatTile
            key={c.key}
            icon={SUMMARY_LOOK[c.key].icon}
            color={SUMMARY_LOOK[c.key].color}
            value={c.value}
            label={c.label}
          />
        ))}
      </Animated.View>

      <View style={styles.cols}>
        {/* Today's homework */}
        <View style={{ flex: 1.4 }}>
          <Label
            text="Today's homework"
            right={<Pill label={`${done}/${TODAYS_HOMEWORK.length} done`} color={BRAND} />}
          />
          <Card>
            {TODAYS_HOMEWORK.map((h, i) => (
              <HomeworkRow
                key={h.key}
                done={h.completed}
                divider={i > 0}
                title={`${h.strategy} · ${h.gameName}`}
                subtitle={h.completed ? `${h.dateLabel} · ${h.fluencyScore}% fluency · ${h.timeSpent}` : h.dateLabel}
              />
            ))}
          </Card>
          <View style={{ marginTop: 16 }}>
            <BigButton
              label={`Remind ${childName} to Practice!`}
              icon="bell"
              variant="coral"
              onPress={() => Alert.alert('Reminder Sent!', `${childName} will get a nudge to practice.`)}
            />
          </View>
        </View>

        {/* This week at a glance */}
        <View style={{ flex: 1 }}>
          <Label text="This week at a glance" />
          <Card style={styles.week}>
            {WEEKLY_CALENDAR.map((d) => (
              <View key={d.label} style={styles.day}>
                <View
                  style={[
                    styles.dayDot,
                    d.status === 'practiced' && { backgroundColor: BRAND },
                    d.status === 'today' && { borderWidth: 3, borderColor: CORAL, backgroundColor: t.cardSolid },
                    d.status === 'upcoming' && { backgroundColor: t.track },
                  ]}>
                  {d.status === 'practiced' ? <Icon name="check" size={18} color="#FFFFFF" strokeWidth={3} /> : null}
                </View>
                <T size={13} weight="bold" color={d.status === 'today' ? CORAL : t.subtext}>
                  {d.label}
                </T>
              </View>
            ))}
          </Card>
          <Card style={styles.legend} padded>
            <LegendDot color={BRAND} label="Practiced" />
            <LegendDot color={CORAL} label="Today" ring />
            <LegendDot color={t.track} label="Coming up" />
          </Card>
        </View>
      </View>

      <Bouncy
        onPress={() => {
          resetOnboarding();
          router.replace('/onboarding/welcome');
        }}
        accessibilityLabel="Restart onboarding"
        style={{ alignSelf: 'center', marginTop: 28 }}>
        <T size={14} color={t.subtext}>
          Restart Onboarding (dev)
        </T>
      </Bouncy>
    </Screen>
  );
}

function LegendDot({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  const t = useAppTheme();
  return (
    <View style={styles.row}>
      <View
        style={[
          { width: 16, height: 16, borderRadius: 8 },
          ring ? { borderWidth: 3, borderColor: color } : { backgroundColor: color },
        ]}
      />
      <T size={14} color={t.subtext}>
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  child: { flexDirection: 'row', alignItems: 'center', gap: 22, padding: 24, paddingRight: 8, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F97316',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  stats: { flexDirection: 'row', gap: 16, marginTop: 18 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  week: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 22, paddingHorizontal: 18 },
  day: { alignItems: 'center', gap: 8 },
  dayDot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  legend: { marginTop: 14, flexDirection: 'row', justifyContent: 'space-around' },
});
