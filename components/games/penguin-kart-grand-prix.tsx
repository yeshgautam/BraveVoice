// Penguin Kart Grand Prix — a real chase-camera racer. The road rushes toward you OutRun-style:
// drag left/right to steer through curves (they push you outward!), and your VOICE is the gas —
// every word is a burst of speed, a smooth start or long stretchy hold fires the TURBO. Race
// Shelly and Bruno over two laps on three tracks (sunny circuit → aurora night → glacier run).
// Everyone always finishes; placement is just for fun. Finish all three races for the Season Cup.

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  useFrameCallback,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

/* ------------------------------------------------------------------ */
/* Season + engine constants                                            */
/* ------------------------------------------------------------------ */

const LAPS = 2;
const STRIPS = 13; // road slices from near (0) to horizon
const DEPTH = 150; // how far ahead we can see, in track units
const K = 0.055; // perspective strength
const UNITS_PER_SEC = 95; // world units at full speed
const CRUISE = 0.34; // idle rolling speed (never stuck)
const BOOST_SECS = 3.2;
const TURBO_SECS = 1.9;
const TURBO_HOLD_MS = 1400;
const RUMBLE = 14; // length of one red/white edge band

type Seg = { l: number; c: number };
type Track = {
  name: string;
  segs: Seg[];
  sky: [string, string];
  far: string; // horizon band (hills / sea)
  ground: string;
  road: string;
  line: string;
  rumbleA: string;
  rumbleB: string;
  night?: boolean;
};

const TRACKS: Track[] = [
  {
    name: 'Sunny Circuit',
    segs: [
      { l: 90, c: 0 },
      { l: 70, c: 0.9 },
      { l: 60, c: 0 },
      { l: 60, c: -1.1 },
      { l: 80, c: 0.3 },
      { l: 60, c: 0 },
      { l: 70, c: -0.7 },
      { l: 50, c: 0 },
    ],
    sky: ['#8FD0FF', '#D8F0FF'],
    far: '#BFE8CD',
    ground: '#9FDD8F',
    road: '#8E8A96',
    line: '#F4F2FF',
    rumbleA: '#E5484D',
    rumbleB: '#F4F2FF',
  },
  {
    name: 'Aurora Night',
    segs: [
      { l: 80, c: 0 },
      { l: 60, c: -1.2 },
      { l: 50, c: 0 },
      { l: 70, c: 1.0 },
      { l: 50, c: 0.5 },
      { l: 70, c: 0 },
      { l: 60, c: -0.8 },
      { l: 60, c: 0.9 },
    ],
    sky: ['#1B2347', '#3A4878'],
    far: '#2C3A66',
    ground: '#DCE8F7',
    road: '#4A5578',
    line: '#9FE6C8',
    rumbleA: '#8B5CF6',
    rumbleB: '#E6EBF4',
    night: true,
  },
  {
    name: 'Glacier Run',
    segs: [
      { l: 70, c: 0.4 },
      { l: 60, c: -0.4 },
      { l: 80, c: 1.2 },
      { l: 60, c: 0 },
      { l: 60, c: -1.2 },
      { l: 60, c: -0.4 },
      { l: 80, c: 0 },
      { l: 50, c: 0.8 },
    ],
    sky: ['#7FC8EE', '#D2F3F0'],
    far: '#A8DCE8',
    ground: '#E8F6FB',
    road: '#7FA6C2',
    line: '#FFFFFF',
    rumbleA: '#14B8A6',
    rumbleB: '#FFFFFF',
  },
];

const RIVALS = [
  { name: 'Shelly', body: '#3E8E4F', trim: '#78C46A', skin: '#6FBB61' },
  { name: 'Bruno', body: '#E5484D', trim: '#F2B98A', skin: '#A86B3C' },
];

const PLACE_LINES = ['You won the race!', 'Second place, super driving!', 'Third place, you finished strong!'];

/* ------------------------------------------------------------------ */
/* Game component                                                       */
/* ------------------------------------------------------------------ */

export default function PenguinKartGrandPrix({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Drag to steer, say the word for SPEED!');

  const [raceIdx, setRaceIdx] = useState(0);
  const [screen, setScreen] = useState<'race' | 'podium'>('race');
  const [countdown, setCountdown] = useState<number | null>(3);
  const [places, setPlaces] = useState<number[]>([]);
  const [lap, setLap] = useState(1);
  const [place, setPlace] = useState(1);
  const [won, setWon] = useState(false);
  const [words, setWords] = useState(() => pickWords(10));
  const wordIdx = useRef(0);
  const [wordN, setWordN] = useState(0);

  const track = TRACKS[raceIdx];
  const L = useMemo(() => track.segs.reduce((a, s) => a + s.l, 0), [track]);
  // flat segment tables for the worklet
  const segStarts = useMemo(() => {
    let z = 0;
    return track.segs.map((s) => {
      const v = z;
      z += s.l;
      return v;
    });
  }, [track]);
  const segCurves = useMemo(() => track.segs.map((s) => s.c), [track]);

  const w = area.width;
  const h = area.height;
  const horizonY = h * 0.32;
  const roadW = Math.min(w * 0.92, 760);

  // strip geometry (precomputed, near → far)
  const geo = useMemo(() => {
    const zs: number[] = [];
    const ps: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= STRIPS; i++) {
      const z = (i / STRIPS) * DEPTH;
      const p = 1 / (1 + z * K);
      zs.push(z);
      ps.push(p);
      ys.push(horizonY + (h - horizonY) * p); // strip bottom edge y
    }
    return { zs, ps, ys };
  }, [h, horizonY]);

  /* ── engine state (UI thread) ─────────────────────────────────── */
  const running = useSharedValue(1);
  const camZ = useSharedValue(0); // position within the lap
  const totalZ = useSharedValue(0); // across laps, for placement
  const speed = useSharedValue(CRUISE);
  const boostS = useSharedValue(0); // seconds of boost left
  const turboS = useSharedValue(0);
  const steerTo = useSharedValue(0);
  const playerX = useSharedValue(0); // -1..1 within road, beyond = grass
  const lean = useSharedValue(0);
  const offroad = useSharedValue(0);
  const r1Z = useSharedValue(30); // rivals start slightly ahead
  const r2Z = useSharedValue(15);
  const lapSv = useSharedValue(0);

  const stripX = useSharedValue<number[]>(new Array(STRIPS).fill(0));
  const stripBand = useSharedValue<number[]>(new Array(STRIPS).fill(0));
  const rival1 = useSharedValue({ x: 0, y: 0, p: 0, show: 0 });
  const rival2 = useSharedValue({ x: 0, y: 0, p: 0, show: 0 });
  const banner = useSharedValue({ x: 0, y: 0, p: 0, show: 0 });

  const finishRace = useCallback(
    (pl: number) => {
      setPlace(pl);
      setPlaces((prev) => [...prev, pl]);
      setScreen('podium');
      fin.cheer(PLACE_LINES[pl - 1]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    },
    [fin]
  );
  const onLapJS = useCallback(
    (n: number) => {
      setLap(Math.min(n + 1, LAPS));
      if (n < LAPS) fin.say(`Lap ${n + 1}! Keep boosting!`, 'cheer');
    },
    [fin]
  );
  const setPlaceJS = useCallback((pl: number) => setPlace(pl), []);

  useFrameCallback((frame) => {
    'worklet';
    if (!running.value) return;
    const dt = Math.min((frame.timeSincePreviousFrame ?? 16) / 1000, 0.05);

    // curvature lookup
    const curveAt = (z: number): number => {
      let zz = z % L;
      if (zz < 0) zz += L;
      for (let s = segStarts.length - 1; s >= 0; s--) {
        if (zz >= segStarts[s]) return segCurves[s];
      }
      return 0;
    };

    // speed: boosts decay in real time
    boostS.value = Math.max(0, boostS.value - dt);
    turboS.value = Math.max(0, turboS.value - dt);
    const off = Math.abs(playerX.value) > 1.08;
    offroad.value = off ? 1 : 0;
    let target = CRUISE;
    if (boostS.value > 0) target = 1.0;
    if (turboS.value > 0) target = 1.28;
    if (off) target = Math.min(target, 0.3);
    const rate = target > speed.value ? 2.2 : 0.55;
    speed.value += (target - speed.value) * Math.min(1, rate * dt);

    // advance
    const dz = speed.value * UNITS_PER_SEC * dt;
    camZ.value += dz;
    totalZ.value += dz;
    if (camZ.value >= L) {
      camZ.value -= L;
      const lapsDone = Math.floor(totalZ.value / L);
      lapSv.value = lapsDone;
      if (lapsDone >= LAPS) {
        running.value = 0;
        const pl = 1 + (r1Z.value > totalZ.value ? 1 : 0) + (r2Z.value > totalZ.value ? 1 : 0);
        runOnJS(finishRace)(pl);
        return;
      }
      runOnJS(onLapJS)(lapsDone);
    }

    // steering + centrifugal pull (curves shove you outward — fight them!)
    const c0 = curveAt(camZ.value + 6);
    playerX.value += (steerTo.value - playerX.value) * Math.min(1, 7 * dt);
    playerX.value -= c0 * speed.value * speed.value * 1.55 * dt;
    playerX.value = Math.max(-1.45, Math.min(1.45, playerX.value));
    lean.value = (steerTo.value - playerX.value) * 1.6 + c0 * speed.value * 0.5;

    // road projection: accumulate curve into lateral offset per strip
    const xs = stripX.value.slice();
    const bands = stripBand.value.slice();
    let x = 0;
    let dx = 0;
    for (let i = 0; i < STRIPS; i++) {
      const zMid = camZ.value + (geo.zs[i] + geo.zs[i + 1]) / 2;
      dx += curveAt(zMid) * 1.35 * (geo.zs[i + 1] - geo.zs[i]) * geo.ps[i] * 0.058;
      x += dx;
      xs[i] = x * (w * 0.5);
      bands[i] = Math.floor(zMid / RUMBLE) % 2;
    }
    stripX.value = xs;
    stripBand.value = bands;

    // rivals: rubber-band racing so it stays close and fun
    const rub = (rz: SharedValue<number>, base: number) => {
      const gap = rz.value - totalZ.value;
      const mult = gap > 90 ? 0.72 : gap < -90 ? 1.3 : 1 + -gap / 450;
      rz.value += base * UNITS_PER_SEC * mult * dt;
    };
    rub(r1Z, 0.56);
    rub(r2Z, 0.52);

    // project a world object at lap-relative distance ahead
    const project = (rel: number, laneX: number) => {
      if (rel < 2 || rel > DEPTH * 0.96) return { x: 0, y: 0, p: 0, show: 0 };
      const p = 1 / (1 + rel * K);
      // lateral road offset at that depth (reuse nearest strip)
      const si = Math.max(0, Math.min(STRIPS - 1, Math.floor((rel / DEPTH) * STRIPS)));
      const rx = xs[si];
      return { x: rx + laneX * (roadW / 2) * p * 0.6, y: horizonY + (h - horizonY) * p, p, show: 1 };
    };
    const relOf = (rz: number) => {
      let rel = (rz % L) - camZ.value;
      if (rel < -L / 2) rel += L;
      if (rel > L / 2) rel -= L;
      return rel;
    };
    rival1.value = project(relOf(r1Z.value), -0.45);
    rival2.value = project(relOf(r2Z.value), 0.45);
    banner.value = project(L - camZ.value < DEPTH ? L - camZ.value : -1, 0);

    // live placement
    const pl = 1 + (r1Z.value > totalZ.value ? 1 : 0) + (r2Z.value > totalZ.value ? 1 : 0);
    runOnJS(setPlaceJS)(pl);
  }, screen === 'race' && countdown === null);

  // 3-2-1-GO countdown gates the engine so the race never starts without the driver.
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      const t = setTimeout(() => setCountdown(null), 650);
      return () => clearTimeout(t);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const t = setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 800);
    return () => clearTimeout(t);
  }, [countdown]);

  /* ── voice = gas ──────────────────────────────────────────────── */
  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const a = voice.lastAttempt();
    const turbo = a.smoothStart || a.heldMs >= TURBO_HOLD_MS;
    if (turbo) {
      turboS.value = TURBO_SECS;
      boostS.value = BOOST_SECS;
      fin.cheer('TURBO!');
    } else {
      boostS.value = BOOST_SECS;
      fin.cheer('Boost!');
    }
    Haptics.impactAsync(turbo ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    wordIdx.current = (wordIdx.current + 1) % words.length;
    setWordN(wordIdx.current);
  };

  const startRace = useCallback(
    (idx: number) => {
      setRaceIdx(idx);
      setScreen('race');
      setLap(1);
      setPlace(1);
      setCountdown(3);
      setWords(pickWords(10));
      wordIdx.current = 0;
      setWordN(0);
      camZ.value = 0;
      totalZ.value = 0;
      speed.value = CRUISE;
      boostS.value = 0;
      turboS.value = 0;
      playerX.value = 0;
      steerTo.value = 0;
      r1Z.value = 30;
      r2Z.value = 15;
      lapSv.value = 0;
      running.value = 1;
      fin.say(`${TRACKS[idx].name}! Drag to steer, words are your engine!`, 'cheer');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fin]
  );

  const nextFromPodium = () => {
    if (raceIdx + 1 < TRACKS.length) startRace(raceIdx + 1);
    else setWon(true);
  };

  const resetSeason = useCallback(() => {
    setPlaces([]);
    setWon(false);
    startRace(0);
  }, [startRace]);

  /* ── touch steering (full play area) ──────────────────────────── */
  const onTouch = (evt: { nativeEvent: { locationX: number } }) => {
    const nx = (evt.nativeEvent.locationX / w) * 2 - 1;
    steerTo.value = Math.max(-1.3, Math.min(1.3, nx * 1.5));
  };
  const onTouchEnd = () => {
    steerTo.value = steerTo.value * 0.6; // ease back toward centre
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={resetSeason}
      progress={`${places.length} / ${TRACKS.length} races`}
      scene={<Sky track={track} w={area.fullWidth} h={area.fullHeight} horizonY={area.y + horizonY} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={screen === 'race' && countdown === null ? words[wordN] : null}
            enabled={screen === 'race' && countdown === null}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={screen === 'podium' ? 'Race finished!' : 'Get ready!'}
          />
        )
      }>
      <View
        style={{ width: w, height: h }}
        onStartShouldSetResponder={() => screen === 'race'}
        onMoveShouldSetResponder={() => screen === 'race'}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        onResponderRelease={onTouchEnd}>
        {/* smooth pseudo-3D road ribbon */}
        <AnimatedRoad geo={geo} stripX={stripX} stripBand={stripBand} w={w} roadW={roadW} track={track} />


        {/* finish banner */}
        <WorldSprite sv={banner} w={w} baseW={roadW * 0.78} anchor={1}>
          <FinishBanner width={roadW * 0.78} />
        </WorldSprite>

        {/* rivals */}
        <WorldSprite sv={rival2} w={w} baseW={120} anchor={1}>
          <RivalKart body={RIVALS[1].body} trim={RIVALS[1].trim} skin={RIVALS[1].skin} />
        </WorldSprite>
        <WorldSprite sv={rival1} w={w} baseW={120} anchor={1}>
          <RivalKart body={RIVALS[0].body} trim={RIVALS[0].trim} skin={RIVALS[0].skin} />
        </WorldSprite>

        {/* player kart */}
        <PlayerKart w={w} h={h} playerX={playerX} lean={lean} turboS={turboS} boostS={boostS} offroad={offroad} roadW={roadW} />

        {/* speed wind lines */}
        <WindLines w={w} h={h} speed={speed} />

        {/* HUD */}
        <View style={styles.hud} pointerEvents="none">
          <View style={styles.pill}>
            <T size={15} weight="heavy" color="#6E6B88">
              LAP
            </T>
            <T size={24} weight="fun" color="#24345F">
              {Math.min(lap, LAPS)} / {LAPS}
            </T>
          </View>
          <View style={[styles.pill, { backgroundColor: '#FFD9A0' }]}>
            <T size={15} weight="heavy" color="#8a6b2f">
              PLACE
            </T>
            <T size={24} weight="fun" color="#24345F">
              {place === 1 ? '1st' : place === 2 ? '2nd' : '3rd'}
            </T>
          </View>
        </View>

        {/* 3-2-1-GO countdown */}
        {countdown !== null ? (
          <View style={styles.podium} pointerEvents="none">
            <Animated.View key={countdown} entering={ZoomIn.springify().damping(9)}>
              <T size={countdown === 0 ? 120 : 160} weight="fun" color="#FFFFFF" style={styles.countText}>
                {countdown === 0 ? 'GO!' : countdown}
              </T>
            </Animated.View>
          </View>
        ) : null}

        {/* podium overlay */}
        {screen === 'podium' ? (
          <Animated.View entering={FadeIn.duration(250)} style={styles.podium}>
            <Animated.View entering={ZoomIn.springify()} style={styles.podiumCard}>
              <T size={60}>{place === 1 ? '🏆' : place === 2 ? '🥈' : '🥉'}</T>
              <T size={30} weight="fun" color="#24345F" style={{ textAlign: 'center' }}>
                {PLACE_LINES[place - 1]}
              </T>
              <T size={16} weight="bold" color="#6E6B88" style={{ textAlign: 'center' }}>
                {track.name} complete!
              </T>
              <View
                style={styles.nextBtn}
                onStartShouldSetResponder={() => true}
                onResponderRelease={nextFromPodium}>
                <T size={22} weight="fun" color="#FFF6EC">
                  {raceIdx + 1 < TRACKS.length ? `Next: ${TRACKS[raceIdx + 1].name} →` : 'Lift the Season Cup! 🏆'}
                </T>
              </View>
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Scene + pieces                                                      */
/* ------------------------------------------------------------------ */

function Sky({ track, w, h, horizonY }: { track: Track; w: number; h: number; horizonY: number }) {
  return (
    <>
      <LinearGradient colors={track.sky} style={StyleSheet.absoluteFill} />
      {track.night ? (
        <Svg width={w} height={horizonY} style={{ position: 'absolute' }}>
          {Array.from({ length: 26 }, (_, i) => (
            <Circle key={i} cx={((i * 97) % w) + 8} cy={((i * 53) % (horizonY - 30)) + 8} r={i % 3 ? 1.6 : 2.6} fill="#F4F2FF" opacity={0.8} />
          ))}
          <Path d={`M0 ${horizonY * 0.5} Q ${w * 0.3} ${horizonY * 0.2} ${w * 0.6} ${horizonY * 0.45} T ${w} ${horizonY * 0.3}`} stroke="#9FE6C8" strokeWidth={26} opacity={0.3} fill="none" strokeLinecap="round" />
          <Path d={`M0 ${horizonY * 0.62} Q ${w * 0.4} ${horizonY * 0.35} ${w * 0.75} ${horizonY * 0.55} T ${w} ${horizonY * 0.42}`} stroke="#C4B5FD" strokeWidth={18} opacity={0.3} fill="none" strokeLinecap="round" />
        </Svg>
      ) : (
        <Svg width={w} height={horizonY} style={{ position: 'absolute' }}>
          <Circle cx={w * 0.82} cy={horizonY * 0.3} r={34} fill="#FFE066" />
          <Circle cx={w * 0.82} cy={horizonY * 0.3} r={48} fill="#FFE066" opacity={0.3} />
          <Ellipse cx={w * 0.25} cy={horizonY * 0.4} rx={60} ry={18} fill="#FFFFFF" opacity={0.9} />
          <Ellipse cx={w * 0.5} cy={horizonY * 0.24} rx={44} ry={14} fill="#FFFFFF" opacity={0.8} />
        </Svg>
      )}
      {/* far hills + ground below horizon */}
      <View style={{ position: 'absolute', top: horizonY - 26, left: 0, right: 0, height: 26, backgroundColor: track.far, borderTopLeftRadius: 60, borderTopRightRadius: 80 }} />
      <View style={{ position: 'absolute', top: horizonY, left: 0, right: 0, bottom: 0, backgroundColor: track.ground }} />
    </>
  );
}

/** The whole road drawn as smooth connected trapezoids in one SVG, animated via stripX. */
function AnimatedRoad({
  geo,
  stripX,
  stripBand,
  w,
  roadW,
  track,
}: {
  geo: { zs: number[]; ps: number[]; ys: number[] };
  stripX: SharedValue<number[]>;
  stripBand: SharedValue<number[]>;
  w: number;
  roadW: number;
  track: Track;
}) {
  const cx = w / 2;
  const ys = geo.ys;
  const ps = geo.ps;

  // Build one closed ribbon: down the right edges near→far, across, up the left edges far→near.
  const roadProps = useAnimatedProps(() => {
    const X = stripX.value;
    let right = '';
    let left = '';
    for (let i = 0; i < STRIPS; i++) {
      const halfBot = (roadW * ps[i]) / 2;
      const halfTop = (roadW * ps[i + 1]) / 2;
      const xb = cx + (X[i] ?? 0);
      const xt = cx + (X[i] ?? 0);
      right += `${i === 0 ? 'M' : 'L'}${xb + halfBot} ${ys[i]} L${xt + halfTop} ${ys[i + 1]} `;
      left = `L${xt - halfTop} ${ys[i + 1]} L${xb - halfBot} ${ys[i]} ` + left;
    }
    return { d: right + left + 'Z' };
  });

  // Rumble ribbons (left + right), coloured per band → two paths (A-band / B-band quads).
  const rumbleA = useAnimatedProps(() => buildRumble(stripX.value, stripBand.value, 0, cx, roadW, ps, ys));
  const rumbleB = useAnimatedProps(() => buildRumble(stripX.value, stripBand.value, 1, cx, roadW, ps, ys));
  const center = useAnimatedProps(() => buildCenter(stripX.value, stripBand.value, cx, roadW, ps, ys));

  return (
    <Svg width={w} height={geo.ys[0]} style={StyleSheet.absoluteFill} pointerEvents="none">
      <AnimatedPath animatedProps={roadProps} fill={track.road} />
      <AnimatedPath animatedProps={rumbleA} fill={track.rumbleA} />
      <AnimatedPath animatedProps={rumbleB} fill={track.rumbleB} />
      <AnimatedPath animatedProps={center} fill={track.line} />
    </Svg>
  );
}

function buildRumble(
  X: number[],
  B: number[],
  band: number,
  cx: number,
  roadW: number,
  ps: number[],
  ys: number[]
) {
  'worklet';
  let d = '';
  for (let i = 0; i < STRIPS; i++) {
    if ((B[i] ?? 0) !== band) continue;
    const halfBot = (roadW * ps[i]) / 2;
    const halfTop = (roadW * ps[i + 1]) / 2;
    const rB = Math.max(5, halfBot * 0.14);
    const rT = Math.max(2, halfTop * 0.14);
    const xb = cx + (X[i] ?? 0);
    const xt = cx + (X[i] ?? 0);
    // right rumble quad
    d += `M${xb + halfBot} ${ys[i]} L${xb + halfBot + rB} ${ys[i]} L${xt + halfTop + rT} ${ys[i + 1]} L${xt + halfTop} ${ys[i + 1]} Z `;
    // left rumble quad
    d += `M${xb - halfBot} ${ys[i]} L${xb - halfBot - rB} ${ys[i]} L${xt - halfTop - rT} ${ys[i + 1]} L${xt - halfTop} ${ys[i + 1]} Z `;
  }
  return { d: d || 'M0 0' };
}

function buildCenter(X: number[], B: number[], cx: number, roadW: number, ps: number[], ys: number[]) {
  'worklet';
  let d = '';
  for (let i = 0; i < STRIPS; i++) {
    if ((B[i] ?? 0) !== 0) continue; // dashes on A-band only
    const lwB = Math.max(2.5, roadW * ps[i] * 0.02);
    const lwT = Math.max(1.5, roadW * ps[i + 1] * 0.02);
    const xb = cx + (X[i] ?? 0);
    const xt = cx + (X[i] ?? 0);
    d += `M${xb - lwB} ${ys[i]} L${xb + lwB} ${ys[i]} L${xt + lwT} ${ys[i + 1]} L${xt - lwT} ${ys[i + 1]} Z `;
  }
  return { d: d || 'M0 0' };
}

/** Positions a child in the world using a projected {x, y, p, show} shared value. */
function WorldSprite({
  sv,
  w,
  baseW,
  anchor,
  children,
}: {
  sv: SharedValue<{ x: number; y: number; p: number; show: number }>;
  w: number;
  baseW: number;
  /** 1 = bottom-anchored at the road surface */
  anchor: number;
  children: React.ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const v = sv.value;
    return {
      opacity: v.show,
      transform: [
        { translateX: w / 2 + v.x - baseW / 2 },
        { translateY: v.y - baseW * anchor * v.p },
        { scale: Math.max(0.05, v.p) },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: baseW }, style]}>
      {children}
    </Animated.View>
  );
}

function FinishBanner({ width }: { width: number }) {
  const squares = 10;
  const sq = width / squares;
  return (
    <View style={{ width, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', borderRadius: 6, overflow: 'hidden' }}>
        {Array.from({ length: squares }, (_, i) => (
          <View key={i} style={{ width: sq, height: sq * 1.6 }}>
            <View style={{ flex: 1, backgroundColor: i % 2 ? '#24345F' : '#FFFFFF' }} />
            <View style={{ flex: 1, backgroundColor: i % 2 ? '#FFFFFF' : '#24345F' }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', width: width + sq, justifyContent: 'space-between' }}>
        <View style={{ width: 6, height: 60, backgroundColor: '#8E8A96' }} />
        <View style={{ width: 6, height: 60, backgroundColor: '#8E8A96' }} />
      </View>
    </View>
  );
}

function RivalKart({ body, trim, skin }: { body: string; trim: string; skin: string }) {
  return (
    <Svg width={120} height={96} viewBox="0 0 120 96">
      <Ellipse cx={60} cy={90} rx={44} ry={6} fill="#000" opacity={0.15} />
      <Circle cx={60} cy={34} r={18} fill={skin} />
      <Circle cx={54} cy={31} r={4.5} fill="#2B2D42" />
      <Circle cx={66} cy={31} r={4.5} fill="#2B2D42" />
      <Path d="M20 62 Q20 46 40 46 L80 46 Q100 46 100 62 L100 74 Q100 82 90 82 L30 82 Q20 82 20 74 Z" fill={body} />
      <Rect x={40} y={40} width={40} height={12} rx={6} fill={trim} />
      <Circle cx={34} cy={84} r={11} fill="#24345F" />
      <Circle cx={86} cy={84} r={11} fill="#24345F" />
      <Circle cx={34} cy={84} r={5} fill="#A9B0D6" />
      <Circle cx={86} cy={84} r={5} fill="#A9B0D6" />
    </Svg>
  );
}

function PlayerKart({
  w,
  h,
  playerX,
  lean,
  turboS,
  boostS,
  offroad,
  roadW,
}: {
  w: number;
  h: number;
  playerX: SharedValue<number>;
  lean: SharedValue<number>;
  turboS: SharedValue<number>;
  boostS: SharedValue<number>;
  offroad: SharedValue<number>;
  roadW: number;
}) {
  const KW = Math.min(190, w * 0.3);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: playerX.value * (roadW / 2) * 0.82 },
      { translateY: offroad.value ? Math.sin(Date.now() / 25) * 3 : 0 },
      { rotate: `${lean.value * 9}deg` },
    ],
  }));
  const flame = useAnimatedStyle(() => ({
    opacity: turboS.value > 0 ? 1 : boostS.value > 0 ? 0.55 : 0,
    transform: [{ scaleY: turboS.value > 0 ? 1.25 : 0.8 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: w / 2 - KW / 2, bottom: h * 0.055, width: KW, alignItems: 'center' }, style]}>
      <Animated.View style={[{ position: 'absolute', bottom: 6, flexDirection: 'row', gap: KW * 0.38 }, flame]}>
        <Svg width={KW * 0.16} height={KW * 0.22} viewBox="0 0 20 28">
          <Path d="M10 28 C2 20 4 10 10 0 C16 10 18 20 10 28 Z" fill="#FF9F1C" />
          <Path d="M10 24 C6 19 7 12 10 6 C13 12 14 19 10 24 Z" fill="#FFD93D" />
        </Svg>
        <Svg width={KW * 0.16} height={KW * 0.22} viewBox="0 0 20 28">
          <Path d="M10 28 C2 20 4 10 10 0 C16 10 18 20 10 28 Z" fill="#FF9F1C" />
          <Path d="M10 24 C6 19 7 12 10 6 C13 12 14 19 10 24 Z" fill="#FFD93D" />
        </Svg>
      </Animated.View>
      <Svg width={KW} height={KW * 0.84} viewBox="0 0 190 160">
        <Ellipse cx={95} cy={150} rx={78} ry={9} fill="#000" opacity={0.18} />
        {/* Fin */}
        <Circle cx={95} cy={52} r={30} fill="#8191B6" />
        <Path d="M95 24 C113 24 123 36 124 52 C124 66 112 76 95 76 C78 76 66 66 66 52 C67 36 77 24 95 24 Z" fill="#8191B6" />
        <Circle cx={95} cy={60} r={18} fill="#FFFFFF" />
        <Circle cx={86} cy={48} r={9} fill="#FFFFFF" />
        <Circle cx={104} cy={48} r={9} fill="#FFFFFF" />
        <Circle cx={86} cy={48} r={4.5} fill="#2B2D42" />
        <Circle cx={104} cy={48} r={4.5} fill="#2B2D42" />
        <Circle cx={86} cy={48} r={12} stroke="#3B4363" strokeWidth={3.4} fill="none" />
        <Circle cx={104} cy={48} r={12} stroke="#3B4363" strokeWidth={3.4} fill="none" />
        <Path d="M90 57 L100 57 L95 64 Z" fill="#FF9F1C" />
        <Ellipse cx={74} cy={56} rx={6} ry={3.6} fill="#FFB3BE" />
        <Ellipse cx={116} cy={56} rx={6} ry={3.6} fill="#FFB3BE" />
        {/* kart body */}
        <Path d="M28 104 Q28 80 60 80 L130 80 Q162 80 162 104 L162 124 Q162 138 146 138 L44 138 Q28 138 28 124 Z" fill="#E8724A" />
        <Path d="M60 80 L130 80 Q162 80 162 104 L162 112 L140 112 Q136 92 112 92 L78 92 Q54 92 50 112 L28 112 L28 104 Q28 80 60 80 Z" fill="#C85A36" opacity={0.5} />
        <Rect x={64} y={70} width={62} height={18} rx={9} fill="#FFD9A0" />
        <Circle cx={52} cy={140} r={17} fill="#24345F" />
        <Circle cx={138} cy={140} r={17} fill="#24345F" />
        <Circle cx={52} cy={140} r={8} fill="#A9B0D6" />
        <Circle cx={138} cy={140} r={8} fill="#A9B0D6" />
        <G stroke="#FFD93D" strokeWidth={4} strokeLinecap="round">
          <Path d="M44 120 L62 120" />
          <Path d="M128 120 L146 120" />
        </G>
      </Svg>
    </Animated.View>
  );
}

function WindLines({ w, h, speed }: { w: number; h: number; speed: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, (speed.value - 0.6) * 1.8) }));
  const anim = useSharedValue(0);
  // one-time loop
  useMemo(() => {
    anim.value = 0;
    anim.value = withRepeat(withSequence(withTiming(1, { duration: 320, easing: Easing.linear }), withTiming(0, { duration: 0 })), -1);
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const l1 = useAnimatedStyle(() => ({ transform: [{ translateY: anim.value * h * 0.5 }] }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Animated.View style={l1}>
        {[0.08, 0.2, 0.84, 0.94].map((fx, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: w * fx,
              top: h * (i % 2 ? 0.1 : -0.05),
              width: 4,
              height: 90 + (i % 2) * 50,
              borderRadius: 2,
              backgroundColor: '#FFFFFF',
              opacity: 0.5,
            }}
          />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  hud: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 14,
  },
  pill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 8,
    alignItems: 'center',
    shadowColor: '#24345F',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  podium: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(16,20,43,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    paddingHorizontal: 34,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
    maxWidth: 440,
  },
  nextBtn: {
    marginTop: 10,
    backgroundColor: '#E8724A',
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  countText: {
    textShadowColor: 'rgba(16,20,43,0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
});
