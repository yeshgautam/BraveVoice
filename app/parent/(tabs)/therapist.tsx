// Parent → My Therapist: who the therapist is (and the class code that connects them), upcoming
// sessions, homework they assigned, and their latest note.

import { Alert, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Avatar, BigButton, BRAND, HomeworkRow, Label, Pill } from '@/components/app/grownup';
import { Card, Icon, Screen, T } from '@/components/app/ui';
import { useAppTheme } from '@/constants/app-theme';
import { RECENT_HOMEWORK_ASSIGNED, THERAPIST_INFO, THERAPIST_NOTE, UPCOMING_SESSIONS } from '@/constants/parent-data';
import { openEmail, openPhone } from '@/lib/actions';
import { getSession } from '@/lib/accounts/session';
import { getAccountById, listStudentsForParent } from '@/lib/accounts/store';

export default function ParentTherapistScreen() {
  const t = useAppTheme();
  const session = getSession();
  const account = session?.role === 'parent' ? session.account : null;
  const child = account ? listStudentsForParent(account.id)[0] : null;
  const therapist = child?.therapistAccountId ? getAccountById(child.therapistAccountId) : null;
  const therapistName = therapist?.displayName ?? THERAPIST_INFO.name;
  return (
    <Screen title="My Therapist" subtitle="Sessions, homework and notes from your child's therapist.">
      <Animated.View entering={FadeInDown.springify().damping(14)}>
        <Card style={styles.who} tint="teal">
          <Avatar initials={THERAPIST_INFO.initials} size={92} color="teal" />
          <View style={{ flex: 1, gap: 4 }}>
            <T size={30} weight="title">
              {therapistName}
            </T>
            <T size={16} color={t.subtext}>
              {THERAPIST_INFO.role}
            </T>
            <View style={{ marginTop: 6 }}>
              <Pill label={`Connected via class code ${THERAPIST_INFO.classCode}`} color="#0F766E" />
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <BigButton
              label="Message"
              icon="message"
              onPress={() => openEmail('therapist@bravevoice.app', 'About my child’s practice')}
            />
            <BigButton
              label="Call"
              icon="phone"
              variant="outline"
              onPress={() => openPhone('+15555550123')}
            />
          </View>
        </Card>
      </Animated.View>

      <View style={styles.cols}>
        <View style={{ flex: 1 }}>
          <Label text="Upcoming sessions" />
          <View style={{ gap: 12 }}>
            {UPCOMING_SESSIONS.map((s) => (
              <Card key={s.key} padded style={{ gap: 10 }}>
                <View style={styles.row}>
                  <Icon name="calendar" size={20} color={BRAND} strokeWidth={2.4} />
                  <T size={18} weight="bold" style={{ flex: 1 }}>
                    {s.dateLabel}
                  </T>
                </View>
                <View style={styles.row}>
                  <Pill label={s.type} color={BRAND} />
                  <Icon name="location" size={16} color={t.subtext} strokeWidth={2.2} />
                  <T size={14} color={t.subtext} style={{ flexShrink: 1 }}>
                    {s.location}
                  </T>
                </View>
                <View style={{ alignSelf: 'flex-start' }}>
                  <BigButton
                    label="Add to Calendar"
                    icon="plus"
                    variant="outline"
                    onPress={() => Alert.alert('Added!', 'Session added to your calendar.')}
                  />
                </View>
              </Card>
            ))}
          </View>
        </View>

        <View style={{ flex: 1 }}>
          <Label text="Recent homework assigned" />
          <Card>
            {RECENT_HOMEWORK_ASSIGNED.map((h, i) => (
              <HomeworkRow
                key={h.key}
                done={h.completed}
                divider={i > 0}
                title={`${h.strategy} · ${h.gameName}`}
                subtitle={h.assignedLabel}
              />
            ))}
          </Card>

          <Label text="Notes from therapist" />
          <Card padded style={{ gap: 12 }} tint="blue">
            <Icon name="message" size={26} color={BRAND} strokeWidth={2.2} />
            <T size={17} style={{ fontStyle: 'italic', lineHeight: 25 }}>
              &quot;{THERAPIST_NOTE.text}&quot;
            </T>
            <View style={styles.between}>
              <T size={15} weight="heavy" color={BRAND}>
                — {THERAPIST_NOTE.author}
              </T>
              <T size={14} color={t.subtext}>
                {THERAPIST_NOTE.dateLabel}
              </T>
            </View>
          </Card>
        </View>
      </View>

      <View style={{ marginTop: 26 }}>
        <BigButton
          label="Message Therapist"
          icon="message"
          onPress={() => openEmail('therapist@bravevoice.app', 'About my child’s practice')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 22, padding: 24 },
  cols: { flexDirection: 'row', gap: 22, alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
