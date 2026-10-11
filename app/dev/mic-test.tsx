// Developer-only BraveMic test bench (bravevoice:///dev/mic-test). Drives ambient and target-word
// modes directly and logs every event, for verifying thresholds in the simulator. Not linked from
// anywhere kids can reach, and shows nothing in production builds.

import { useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBraveMic } from '@/hooks/use-brave-mic';
import { getMicDebugState, subscribeMic } from '@/lib/brave-mic';
import { finSpeak } from '@/lib/fin-voice';

export default function MicTest() {
  const [target, setTarget] = useState('penguin');
  const [log, setLog] = useState<string[]>([]);
  const add = (line: string) =>
    setLog((l) => [`${new Date().toISOString().slice(17, 23)}  ${line}`, ...l].slice(0, 40));
  const [mode, setMode] = useState<'ambient' | 'targetWord'>('ambient');

  const mic = useBraveMic({
    mode,
    targetWord: mode === 'targetWord' ? target : undefined,
    onWord: (n) => add(`word ${n}`),
    onVoiceStart: () => add('voice start'),
    onVoiceEnd: (ms) => add(`voice end (voiced total ${ms}ms)`),
    onTargetAttempt: (a) => add(`ATTEMPT matched=${a.matched} heard=${a.heardSomething} target=${a.target}`),
    onFluencyHint: (h) => add(`hint ${h}`),
    onSilence: (s) => (s % 5 === 0 ? add(`silence ${s}s`) : undefined),
    onListeningChange: (on) => add(`listening ${on}`),
  });
  const bar = useAnimatedStyle(() => ({ width: `${Math.round(mic.volume.value * 100)}%` }));

  const d = useSyncExternalStore(subscribeMic, () => {
    const x = getMicDebugState();
    return `db ${x.db.toFixed(1)} · floor ${x.floorDb.toFixed(1)} · thr ${x.thresholdDb.toFixed(1)}${x.calibrating ? ' (calibrating)' : ''} · voicing ${x.voicing} · heard "${x.hypothesis}" · ASR on-device ${x.onDeviceRecognition} · speech ${x.speechAllowed} · held ${x.heldForFin} · err ${x.lastError || '—'} · stop ${x.lastStopReason || '—'}`;
  });

  if (!__DEV__) return null;
  const Btn = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={styles.btn} accessibilityLabel={label}>
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.fill}>
      <Text style={styles.h}>BraveMic test bench</Text>
      <Text style={styles.p}>
        mode {mode} · listening {String(mic.listening)} · words {mic.wordCount}
        {mic.permissionDenied ? ' · PERMISSION DENIED' : ''}
      </Text>
      <Text style={styles.p}>{d}</Text>
      <View style={styles.meter}>
        <Animated.View style={[styles.fill2, bar]} />
      </View>
      <View style={styles.row}>
        <Btn
          label="Ambient"
          onPress={() => {
            setMode('ambient');
            mic.stop();
            add('mode ambient');
          }}
        />
        <Btn
          label="Target: penguin"
          onPress={() => {
            setMode('targetWord');
            setTarget('penguin');
            mic.stop();
            add('mode target penguin');
          }}
        />
        <Btn label="Start" onPress={() => mic.start().then((ok) => add(`start → ${ok}`))} />
        <Btn
          label="Stop"
          onPress={() => {
            mic.stop();
            add('stop');
          }}
        />
        <Btn label="Fin talks" onPress={() => finSpeak('celebrate')} />
        <Btn label="Clear" onPress={() => setLog([])} />
      </View>
      <ScrollView style={styles.log}>
        {log.map((l, i) => (
          <Text key={i} style={styles.logLine}>
            {l}
          </Text>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0F172A', padding: 24 },
  h: { color: '#FFFFFF', fontSize: 28, fontWeight: '800' },
  p: { color: '#CBD5E1', fontSize: 16, marginVertical: 8 },
  meter: { height: 24, borderRadius: 12, backgroundColor: '#1E293B', overflow: 'hidden', marginVertical: 8 },
  fill2: { height: 24, backgroundColor: '#22C55E' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 8 },
  btn: { backgroundColor: '#2563EB', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 14 },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  log: { flex: 1, backgroundColor: '#020617', borderRadius: 12, padding: 12, marginTop: 8 },
  logLine: { color: '#A7F3D0', fontSize: 14, fontFamily: 'Menlo' },
});
