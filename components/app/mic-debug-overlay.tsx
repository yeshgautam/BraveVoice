// Dev-only BraveMic debug overlay (Settings → Developer → Mic debug overlay). Shows the live
// loudness against the noise floor and voice threshold, voice/word ticks, the recognizer's
// hypothesis and the last attempt/hint — for tuning thresholds in the simulator. Never shipped to
// kids: renders nothing in production builds.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getMicDebugState, isMicDebugEnabled, MIC_TUNING, onMicDebugToggle, subscribeMic } from '@/lib/brave-mic';

const MIN_DB = -90;
const MAX_DB = 0;
const pct = (db: number) => `${Math.max(0, Math.min(100, ((db - MIN_DB) / (MAX_DB - MIN_DB)) * 100))}%` as const;

export function MicDebugOverlay() {
  const [enabled, setEnabled] = useState(isMicDebugEnabled);
  useEffect(() => onMicDebugToggle(setEnabled), []);
  if (!__DEV__ || !enabled) return null;
  return <Panel />;
}

function Panel() {
  const [, force] = useState(0);
  useSyncExternalStore(
    (l) => subscribeMic(l),
    () => getMicDebugState().db + getMicDebugState().wordCount * 1000 + (getMicDebugState().listening ? 1 : 0)
  );
  const s = getMicDebugState();
  // Flash the word tick for a moment after each counted word.
  const flash = Date.now() - s.lastWordAt < 300;
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 250);
    return () => clearInterval(id);
  }, []);

  return (
    <View pointerEvents="none" style={styles.panel}>
      <Text style={styles.title}>
        BraveMic {s.available ? '' : '(no native)'} ·{' '}
        {s.listening ? 'LISTENING' : s.heldForFin ? 'held for Fin' : 'off'}
        {s.calibrating ? ' · calibrating' : ''}
      </Text>
      <Text style={styles.line}>
        mode {s.mode ?? '—'} {s.target ? `· target "${s.target}"` : ''} · stop: {s.lastStopReason || '—'}
      </Text>
      <View style={styles.meter}>
        <View style={[styles.fill, { width: pct(s.db), backgroundColor: s.voicing ? '#22C55E' : '#60A5FA' }]} />
        <View style={[styles.mark, { left: pct(s.floorDb), backgroundColor: '#F59E0B' }]} />
        <View style={[styles.mark, { left: pct(s.thresholdDb), backgroundColor: '#EF4444' }]} />
      </View>
      <Text style={styles.line}>
        {s.db.toFixed(1)} dB · floor {s.floorDb.toFixed(1)} · thr {s.thresholdDb.toFixed(1)} · vol {s.volume.toFixed(2)}
      </Text>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: s.voicing ? '#22C55E' : '#475569' }]} />
        <Text style={styles.line}>
          voice {s.voicing ? 'ON' : 'off'} · voiced {(s.voicedMs / 1000).toFixed(1)}s
        </Text>
        <View style={[styles.tick, { backgroundColor: flash ? '#FACC15' : '#334155' }]}>
          <Text style={styles.tickText}>words {s.wordCount}</Text>
        </View>
      </View>
      <Text style={styles.line}>silence {s.silenceSec}s</Text>
      <Text style={styles.line} numberOfLines={2}>
        heard: {s.hypothesis ? `"${s.hypothesis}"` : '—'}
      </Text>
      <Text style={styles.line} numberOfLines={1}>
        attempt: {s.lastAttempt || '—'}
      </Text>
      <Text style={styles.line} numberOfLines={1}>
        hint: {s.lastHint || '—'}
      </Text>
      <Text style={styles.small}>
        on-device ASR {s.onDeviceRecognition ? 'yes' : 'NO'} · speech perm {s.speechAllowed ? 'yes' : 'no'} · mic perm{' '}
        {s.micAllowed ? 'yes' : 'no'}
      </Text>
      <Text style={styles.small}>
        margin {MIC_TUNING.voiceMarginDb}dB · onset {MIC_TUNING.onsetMs}ms · gap {MIC_TUNING.wordGapMs}ms · word{' '}
        {MIC_TUNING.wordMinMs}ms · tick {MIC_TUNING.longTickMs}ms
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: 60,
    right: 12,
    width: 340,
    backgroundColor: 'rgba(15,23,42,0.88)',
    borderRadius: 14,
    padding: 12,
    gap: 4,
    zIndex: 9999,
  },
  title: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  line: { color: '#E2E8F0', fontSize: 12, fontVariant: ['tabular-nums'] },
  small: { color: '#94A3B8', fontSize: 10 },
  meter: { height: 14, borderRadius: 7, backgroundColor: '#1E293B', overflow: 'hidden', marginVertical: 2 },
  fill: { height: 14 },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  tick: { marginLeft: 'auto', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  tickText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
