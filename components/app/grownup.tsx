// Building blocks for the grown-up apps (Parent and Therapist), on top of the same glass UI kit
// the kids' app uses, so they follow Settings → UI design / dark mode / text size too.

import { LinearGradient } from 'expo-linear-gradient';
import { Alert, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, Path, Stop, LinearGradient as SvgGradient, Text as SvgText } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Card, Icon, IconName, T } from '@/components/app/ui';
import { CANDY, CandyKey, useAppTheme } from '@/constants/app-theme';

export const BRAND = '#1A6FA8';
export const CORAL = '#E8724A';
export const GREEN = '#22A55B';
export const AMBER = '#F2B705';

export const comingSoon = (title: string, message = 'Coming soon.') => Alert.alert(title, message);

/** Initials in a gradient circle. */
export function Avatar({ initials, size = 64, color = 'blue' }: { initials: string; size?: number; color?: CandyKey }) {
  return (
    <LinearGradient
      colors={CANDY[color]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <T size={size * 0.36} weight="title" color="#FFFFFF">
        {initials}
      </T>
    </LinearGradient>
  );
}

/** A number with a label, e.g. "84%  Fluency score". */
export function StatTile({
  icon,
  color,
  value,
  label,
  style,
}: {
  icon: IconName;
  color: CandyKey;
  value: string;
  label: string;
  style?: object;
}) {
  const t = useAppTheme();
  return (
    <Card style={[styles.stat, style]}>
      <View style={[styles.statIcon, { backgroundColor: `${CANDY[color][1]}22` }]}>
        <Icon name={icon} size={22} color={CANDY[color][1]} strokeWidth={2.4} />
      </View>
      <T size={30} weight="title" numberOfLines={1}>
        {value}
      </T>
      <T size={14} color={t.subtext}>
        {label}
      </T>
    </Card>
  );
}

export function ProgressBar({ value, color = BRAND, height = 10 }: { value: number; color?: string; height?: number }) {
  const t = useAppTheme();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: t.track, overflow: 'hidden', flex: 1 }}>
      <View
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          height,
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

/** Small rounded status label. */
export function Pill({ label, color = BRAND, solid = false }: { label: string; color?: string; solid?: boolean }) {
  return (
    <View style={[styles.pill, { backgroundColor: solid ? color : `${color}1F` }]}>
      <T size={13} weight="heavy" color={solid ? '#FFFFFF' : color}>
        {label}
      </T>
    </View>
  );
}

export function BigButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled = false,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  variant?: 'primary' | 'coral' | 'outline';
  disabled?: boolean;
}) {
  const bg = variant === 'primary' ? BRAND : variant === 'coral' ? CORAL : 'transparent';
  const fg = variant === 'outline' ? BRAND : '#FFFFFF';
  return (
    <Bouncy onPress={onPress} disabled={disabled} accessibilityLabel={label}>
      <View
        style={[
          styles.big,
          { backgroundColor: disabled ? '#B8C2D0' : bg, borderColor: variant === 'outline' ? BRAND : 'transparent' },
        ]}>
        {icon ? <Icon name={icon} size={22} color={fg} strokeWidth={2.4} /> : null}
        <T size={19} weight="title" color={fg}>
          {label}
        </T>
      </View>
    </Bouncy>
  );
}

/** Done / not done homework line. */
export function HomeworkRow({
  done,
  title,
  subtitle,
  divider,
}: {
  done: boolean;
  title: string;
  subtitle: string;
  divider?: boolean;
}) {
  const t = useAppTheme();
  return (
    <View style={[styles.hw, divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.hairline }]}>
      <View style={[styles.hwCheck, done ? { backgroundColor: GREEN } : { borderWidth: 2.5, borderColor: t.label }]}>
        {done ? <Icon name="check" size={18} color="#FFFFFF" strokeWidth={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <T size={17} weight="bold">
          {title}
        </T>
        <T size={14} color={t.subtext}>
          {subtitle}
        </T>
      </View>
      {done ? <Pill label="Done" color={GREEN} /> : <Pill label="To do" color={CORAL} />}
    </View>
  );
}

/** Upper-case section label with a colored dot (for grown-up screens' dense layouts). */
export function Label({ text, right }: { text: string; right?: React.ReactNode }) {
  const t = useAppTheme();
  return (
    <View style={styles.label}>
      <T size={13} weight="heavy" color={t.subtext} style={{ letterSpacing: 0.8 }}>
        {text.toUpperCase()}
      </T>
      {right}
    </View>
  );
}

/** Line chart of 0–100 scores with a dashed target line. */
export function LineChart({
  width,
  height = 220,
  values,
  target,
  labels,
  seriesLabel = 'Average',
  color = BRAND,
}: {
  width: number;
  height?: number;
  values: number[];
  target?: number;
  labels: string[];
  seriesLabel?: string;
  color?: string;
}) {
  const t = useAppTheme();
  const padL = 36;
  const padB = 30;
  const padT = 14;
  const w = width - padL - 40;
  const h = height - padB - padT;
  const x = (i: number) => padL + (values.length === 1 ? w / 2 : (i / (values.length - 1)) * w);
  const y = (v: number) => padT + h - (v / 100) * h;
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
  const area = `${line} L${x(values.length - 1)} ${padT + h} L${x(0)} ${padT + h} Z`;
  return (
    <View>
      <Svg width={width} height={height}>
        <Defs>
          <SvgGradient id="lc" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.28} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </SvgGradient>
        </Defs>
        {[0, 25, 50, 75, 100].map((g) => (
          <G key={g} y={y(g)} label={`${g}`} padL={padL} width={padL + w} color={t.hairline} text={t.subtext} />
        ))}
        {target !== undefined ? (
          <Line
            x1={padL}
            x2={padL + w}
            y1={y(target)}
            y2={y(target)}
            stroke={CORAL}
            strokeWidth={2}
            strokeDasharray="6 6"
          />
        ) : null}
        <Path d={area} fill="url(#lc)" />
        <Path d={line} stroke={color} strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {values.map((v, i) => (
          <Circle key={i} cx={x(i)} cy={y(v)} r={6} fill="#FFFFFF" stroke={color} strokeWidth={3} />
        ))}
        {labels.map((l, i) => (
          <SvgText
            key={l}
            x={x(i)}
            y={height - 8}
            fontSize={13}
            fontFamily="Nunito_700Bold"
            fill={t.subtext}
            textAnchor="middle">
            {l}
          </SvgText>
        ))}
      </Svg>
      <View style={styles.legend}>
        <View style={[styles.legendDot, { backgroundColor: color }]} />
        <T size={13} color={t.subtext}>
          {seriesLabel}
        </T>
        {target !== undefined ? (
          <>
            <View style={[styles.legendDash, { backgroundColor: CORAL }]} />
            <T size={13} color={t.subtext}>
              Target {target}%
            </T>
          </>
        ) : null}
      </View>
    </View>
  );
}

function G({
  y,
  label,
  padL,
  width,
  color,
  text,
}: {
  y: number;
  label: string;
  padL: number;
  width: number;
  color: string;
  text: string;
}) {
  return (
    <>
      <Line x1={padL} x2={width} y1={y} y2={y} stroke={color} strokeWidth={1} />
      <SvgText x={padL - 8} y={y + 4} fontSize={11} fontFamily="Nunito_600SemiBold" fill={text} textAnchor="end">
        {label}
      </SvgText>
    </>
  );
}

const styles = StyleSheet.create({
  stat: { padding: 18, gap: 4, flex: 1 },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  pill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  big: {
    minHeight: 64,
    borderRadius: 32,
    borderWidth: 2,
    paddingHorizontal: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  hw: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 18 },
  hwCheck: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendDash: { width: 18, height: 3, borderRadius: 2, marginLeft: 10 },
});
