// Settings → Appearance → UI design. Seven looks, each tile a tiny live sample of that style
// (drawn on its own, so every tile shows its look whatever design is active right now).

import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { Bouncy } from '@/components/app/glass';
import { Icon } from '@/components/app/ui';
import { DESIGNS, useAppTheme } from '@/constants/app-theme';
import { DesignKey } from '@/contexts/settings-context';

const ORDER: DesignKey[] = ['glass', 'flat', 'minimal', 'neumorph', 'skeuo', 'brutalist', 'handdrawn'];

export function DesignPicker({ value, onChange }: { value: DesignKey; onChange: (d: DesignKey) => void }) {
  return (
    <View style={styles.grid}>
      {ORDER.map((key) => (
        <Bouncy
          key={key}
          waitForFlip={false}
          onPress={() => onChange(key)}
          accessibilityRole="radio"
          accessibilityLabel={DESIGNS[key].name}
          accessibilityState={{ selected: key === value }}
          style={styles.cell}>
          <DesignTile design={key} selected={key === value} />
        </Bouncy>
      ))}
    </View>
  );
}

function DesignTile({ design, selected }: { design: DesignKey; selected: boolean }) {
  const t = useAppTheme();
  const spec = DESIGNS[design];
  return (
    <View style={[styles.tileRing, { borderColor: selected ? t.accent : 'transparent' }]}>
      <View style={styles.tile}>
        <Sample design={design} />
        {selected ? (
          <View style={[styles.check, { backgroundColor: t.accent }]}>
            <Icon name="check" size={16} color="#FFFFFF" strokeWidth={3.2} />
          </View>
        ) : null}
      </View>
      <View style={styles.caption}>
        <Text style={{ fontFamily: spec.font.title ?? 'Fredoka_700Bold', fontSize: t.fs(17), color: t.text }}>
          {spec.name}
        </Text>
        <Text
          numberOfLines={2}
          style={{ fontFamily: 'Nunito_600SemiBold', fontSize: t.fs(12.5), color: t.subtext, textAlign: 'center' }}>
          {spec.blurb}
        </Text>
      </View>
    </View>
  );
}

/** A miniature screen in the given style: background, one card, a button and a couple of lines. */
function Sample({ design }: { design: DesignKey }) {
  switch (design) {
    case 'glass':
      return (
        <LinearGradient colors={['#F6F4FC', '#E8EDF7']} style={styles.sample}>
          <View style={[styles.blob, { backgroundColor: '#C4B5FD', left: -18, top: -14 }]} />
          <View style={[styles.blob, { backgroundColor: '#99F6E4', right: -22, bottom: -20 }]} />
          <View
            style={[
              styles.miniCard,
              { backgroundColor: 'rgba(255,255,255,0.6)', borderColor: '#FFFFFF', borderWidth: 1.5, borderRadius: 14 },
            ]}>
            <LinearGradient colors={['#A78BFA', '#7C5CF5']} style={[styles.dot, { borderRadius: 10 }]} />
            <Lines color="rgba(28,26,51,0.25)" />
          </View>
        </LinearGradient>
      );
    case 'flat':
      return (
        <View style={[styles.sample, { backgroundColor: '#F2F4F9' }]}>
          <View
            style={[
              styles.miniCard,
              {
                backgroundColor: '#FFFFFF',
                borderRadius: 14,
                shadowColor: '#3B3F5C',
                shadowOpacity: 0.1,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 3 },
              },
            ]}>
            <View style={[styles.dot, { backgroundColor: '#22C55E', borderRadius: 10 }]} />
            <Lines color="#DADFEA" />
          </View>
          <View style={[styles.pill, { backgroundColor: '#3B82F6' }]} />
        </View>
      );
    case 'minimal':
      return (
        <View style={[styles.sample, { backgroundColor: '#FFFFFF' }]}>
          <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 30, color: '#111111', letterSpacing: -1 }}>Aa</Text>
          <View style={{ width: '70%', height: 1, backgroundColor: '#E6E6E6', marginVertical: 8 }} />
          <View style={[styles.pill, { backgroundColor: '#111111', width: 38, marginTop: 0 }]} />
        </View>
      );
    case 'neumorph':
      return (
        <View style={[styles.sample, { backgroundColor: '#E3E7EF' }]}>
          <View style={styles.neuKnobShade}>
            <View style={styles.neuKnobLight} />
            <View style={styles.neuKnobInner} />
          </View>
        </View>
      );
    case 'skeuo':
      return (
        <LinearGradient colors={['#E2E4EA', '#BFC3CC']} style={styles.sample}>
          <View style={styles.skeuoKnobShadow}>
            <LinearGradient colors={['#FFFFFF', '#C9CCD3']} style={styles.skeuoKnob}>
              <LinearGradient colors={['#D3D6DC', '#F7F7F9']} style={styles.skeuoKnobFace} />
            </LinearGradient>
          </View>
          <View style={styles.skeuoKey}>
            <LinearGradient colors={['#4F8DFF', '#1F5FE0']} style={StyleSheet.absoluteFill} />
          </View>
        </LinearGradient>
      );
    case 'brutalist':
      return (
        <View style={[styles.sample, { backgroundColor: '#FFF8E7' }]}>
          <View style={styles.brutalCard}>
            <Text style={{ fontFamily: 'SpaceGrotesk_700Bold', fontSize: 22, color: '#000000', letterSpacing: -0.5 }}>
              BOLD
            </Text>
          </View>
          <View
            style={[
              styles.brutalCard,
              { backgroundColor: '#FFD23F', paddingVertical: 2, marginTop: 8, transform: [{ rotate: '-4deg' }] },
            ]}>
            <Text style={{ fontFamily: 'SpaceMono_700Bold', fontSize: 10, color: '#000000' }}>★ GO ★ GO ★</Text>
          </View>
        </View>
      );
    case 'handdrawn':
      return (
        <View style={[styles.sample, { backgroundColor: '#FFF9EC' }]}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.ruled, { top: 14 + i * 26 }]} />
          ))}
          <View style={styles.handCard}>
            <Text style={{ fontFamily: 'PatrickHand_400Regular', fontSize: 24, color: '#26221C' }}>hi Fin!</Text>
          </View>
          <Text
            style={{
              fontFamily: 'PatrickHand_400Regular',
              fontSize: 22,
              color: '#E5484D',
              position: 'absolute',
              right: 12,
              top: 6,
            }}>
            ✿
          </Text>
        </View>
      );
  }
}

function Lines({ color }: { color: string }) {
  return (
    <View style={{ flex: 1, gap: 5 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: '90%' }} />
      <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: '60%' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  cell: { width: '23.4%' },
  tileRing: { borderWidth: 3, borderRadius: 24, padding: 4, gap: 8 },
  tile: { height: 120, borderRadius: 18, overflow: 'hidden' },
  caption: { alignItems: 'center', paddingHorizontal: 4, paddingBottom: 6, gap: 2, minHeight: 64 },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  sample: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  blob: { position: 'absolute', width: 80, height: 80, borderRadius: 40, opacity: 0.7 },
  miniCard: { width: '78%', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 },
  dot: { width: 22, height: 22 },
  pill: { width: 50, height: 14, borderRadius: 7, marginTop: 10 },
  neuKnobShade: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E3E7EF',
    shadowColor: '#A3B1C6',
    shadowOpacity: 0.7,
    shadowRadius: 8,
    shadowOffset: { width: 6, height: 6 },
    alignItems: 'center',
    justifyContent: 'center',
  },
  neuKnobLight: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 35,
    backgroundColor: '#E3E7EF',
    shadowColor: '#FFFFFF',
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: -6, height: -6 },
  },
  neuKnobInner: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#DCE1EA',
    borderWidth: 1,
    borderColor: '#EEF1F6',
  },
  skeuoKnobShadow: {
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 5 },
  },
  skeuoKnob: { width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center' },
  skeuoKnobFace: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)' },
  skeuoKey: {
    position: 'absolute',
    right: 14,
    bottom: 12,
    width: 26,
    height: 26,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#0E3FA8',
  },
  brutalCard: {
    backgroundColor: '#FF90E8',
    borderWidth: 2.5,
    borderColor: '#000000',
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 4, height: 4 },
  },
  ruled: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: 'rgba(38,34,28,0.15)' },
  handCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#26221C',
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 22,
    borderBottomLeftRadius: 8,
    transform: [{ rotate: '-3deg' }],
  },
});
