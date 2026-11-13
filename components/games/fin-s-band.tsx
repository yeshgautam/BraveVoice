// Fin's Band: an ice-stage concert under the northern lights. A short song (a 3–5 word sentence)
// is written on the staff, one note per word. Saying a word plays its note: the note lights up and
// hops, an instrument bounces and little music notes float off the stage (with a light haptic
// "beat" — there's no sound, on purpose). When every note is lit, the kid sings the whole sentence
// and the band plays the song: the notes dance one by one, the spotlights sweep and everyone
// bounces. Each song unlocks the next instrument (drums → guitar → keys → saxophone); the fourth
// song is the full-band finale and wins the badge.
//
// Any heard attempt plays the note — bumps and repeats still make music. A smooth start turns the
// note gold and adds a light to the Rhythm meter; five lights call an "Encore!" light show. The
// meter only ever fills (bonus only, never a penalty).

import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import { T } from '@/components/app/ui';
import {
  AreaSize,
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const SONGS = 4; // the 4th is the full-band finale
const GROOVE_MAX = 5;
const BEAT_MS = 480;
const METER_W = 170; // the Rhythm meter, top-left

/** Songs grow a little: two short ones, a longer one, then a 5-word finale. */
const SHORT = [
  'I like fish',
  'Snow is fun',
  'Fin can dance',
  'Stars are bright',
  'Hello, my friend',
  'Let’s play music',
];
const MEDIUM = ['Look at the stars', 'We love to sing', 'The sun is up', 'Penguins slide on ice', 'Play the big drum'];
const FINALE = ['We are the best band', 'Fin and friends play music', 'Everyone sing along with me'];

function makeSongs() {
  const s = shuffle(SHORT);
  return [s[0], s[1], pick(MEDIUM), pick(FINALE)];
}

/** Note heights on the staff (0 = bottom line … 8 = top line), a cheerful little tune per song. */
const TUNES = [
  [2, 4, 6, 4, 7],
  [4, 6, 8, 5, 3],
  [1, 3, 5, 7, 5],
  [6, 4, 2, 4, 8],
  [3, 5, 4, 6, 7],
];

type Inst = 'drums' | 'guitar' | 'keys' | 'sax';
const BAND: { id: Inst; name: string; color: string }[] = [
  { id: 'drums', name: 'Drums', color: '#EF4444' },
  { id: 'guitar', name: 'Guitar', color: '#F97316' },
  { id: 'keys', name: 'Keys', color: '#8B5CF6' },
  { id: 'sax', name: 'Saxophone', color: '#EAB308' },
];

const wordsOf = (song: string) => song.split(' ').map((w) => w.replace(/[^A-Za-z’']/g, ''));

type Phase = 'words' | 'sing' | 'playing' | 'finale';

export default function FinsBand({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say each word to play its note!');
  const [songs, setSongs] = useState(makeSongs);
  const [tunes, setTunes] = useState(() => shuffle(TUNES));
  const [songIx, setSongIx] = useState(0);
  const [wordIx, setWordIx] = useState(0);
  const [golden, setGolden] = useState<boolean[]>([]);
  const [phase, setPhase] = useState<Phase>('words');
  const [beat, setBeat] = useState(0); // bumps on every note played
  const [active, setActive] = useState(-1); // the note that's hopping right now
  const [groove, setGroove] = useState(0);
  const [encore, setEncore] = useState(0); // bumps on each Encore! light show
  const [unlocked, setUnlocked] = useState(1);
  const [won, setWon] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const song = songs[songIx];
  const words = useMemo(() => wordsOf(song), [song]);
  const tune = tunes[songIx % tunes.length];

  /** One beat: a note hops, an instrument bounces, a light tap on the hand. */
  const playNote = (i: number, strong = false) => {
    setActive(i);
    setBeat((b) => b + 1);
    Haptics.impactAsync(strong ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  };

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSongs(makeSongs());
    setTunes(shuffle(TUNES));
    setSongIx(0);
    setWordIx(0);
    setGolden([]);
    setPhase('words');
    setActive(-1);
    setGroove(0);
    setUnlocked(1);
    setWon(false);
    fin.say('Warm up the drums — a new show!', 'wave');
  }, [fin]);

  /** A smooth start lights a Rhythm bulb; the fifth sets off an Encore! and the meter starts over. */
  const addGroove = () => {
    if (groove + 1 < GROOVE_MAX) return setGroove(groove + 1);
    setGroove(GROOVE_MAX);
    setEncore((e) => e + 1);
    later(() => setGroove(0), 1600);
  };

  const playSong = () => {
    setPhase('playing');
    fin.set('dance', 'Hit it, band!');
    words.forEach((_, i) => later(() => playNote(i, i === words.length - 1), i * BEAT_MS));
    // A quick reprise: everything bounces together twice.
    const end = words.length * BEAT_MS;
    later(() => playNote(-2, true), end + 120);
    later(() => playNote(-2, true), end + 120 + BEAT_MS);
    later(
      () => {
        setActive(-1);
        const done = songIx + 1;
        if (done >= SONGS) {
          // The finale: the full band jams a few beats, then the badge.
          setPhase('finale');
          fin.set('celebrate', 'The whole band — what a finale!');
          for (let b = 0; b < 6; b++) later(() => playNote(-2, b % 2 === 0), b * 380);
          later(() => setWon(true), 6 * 380 + 600);
          return;
        }
        const newInst = BAND[Math.min(unlocked, BAND.length - 1)];
        if (unlocked < BAND.length) setUnlocked((u) => u + 1);
        fin.set('celebrate', `You unlocked the ${newInst.name}!`, 2400);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        later(() => {
          setSongIx(done);
          setWordIx(0);
          setGolden([]);
          setPhase('words');
          fin.say(`New song! The ${newInst.name} joins in.`, 'wave');
        }, 2400);
      },
      end + 120 + BEAT_MS * 2 + 300
    );
  };

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const { smoothStart } = voice.lastAttempt();
    if (smoothStart) addGroove();
    if (phase === 'words') {
      const i = wordIx;
      setGolden((g) => {
        const next = [...g];
        next[i] = smoothStart;
        return next;
      });
      playNote(i);
      setWordIx(i + 1);
      if (i + 1 >= words.length) {
        setPhase('sing');
        fin.set('surprised', 'All the notes are lit! Now sing the whole song!');
      } else if (smoothStart) fin.set('proud', 'Smooth start — a golden note!', 1800);
      else fin.cheer(pick(['What a note!', 'Bum-bum!', 'Groovy!', 'Rock on!', 'Nice beat!']));
    } else if (phase === 'sing') {
      playSong();
    }
  };

  const micWord = phase === 'words' ? words[wordIx] : phase === 'sing' ? song : null;
  const marquee = phase === 'words' ? words[wordIx] : song;

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`Song ${Math.min(songIx + 1, SONGS)} / ${SONGS}`}
      scene={
        <ConcertScene area={area} beat={beat} playing={phase === 'playing' || phase === 'finale'} encore={encore} />
      }
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={micWord}
            enabled={!!micWord && !won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            showWord={false}
            hint="The band is playing!"
          />
        )
      }>
      <View style={{ width: area.width, height: area.height }}>
        <Marquee
          text={marquee ?? ''}
          sing={phase !== 'words'}
          label={
            phase === 'words' ? 'SAY THE NOTE' : phase === 'sing' ? 'NOW SING THE WHOLE SONG' : 'THE BAND IS PLAYING!'
          }
          width={area.width}
          height={area.height * 0.16}
          songKey={`${songIx}-${wordIx}-${phase}`}
        />
        <RhythmMeter groove={groove} encore={encore} />
        <Staff
          area={area}
          words={words}
          tune={tune}
          lit={wordIx}
          golden={golden}
          active={active}
          beat={beat}
          unlocked={unlocked}
          songIx={songIx}
        />
        <Band area={area} unlocked={unlocked} beat={beat} active={active} />
        {encore ? <EncoreBurst key={encore} width={area.width} height={area.height} /> : null}
      </View>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ */
/* Marquee + rhythm meter                                               */
/* ------------------------------------------------------------------ */

function Marquee({
  text,
  sing,
  label,
  width,
  height,
  songKey,
}: {
  text: string;
  sing: boolean;
  label: string;
  width: number;
  height: number;
  songKey: string;
}) {
  // Leave room for the Rhythm meter in the corner.
  const inner = width - 2 * METER_W;
  const size = Math.min(sing ? 54 : 76, height * (sing ? 0.42 : 0.6), (inner * 1.7) / Math.max(4, text.length));
  return (
    <View
      style={{
        position: 'absolute',
        left: METER_W,
        top: 0,
        width: inner,
        height,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      }}>
      <T size={16} weight="heavy" color="#F9A8D4">
        {label}
      </T>
      <Animated.View key={songKey} entering={ZoomIn.springify().damping(11)}>
        <T
          size={size}
          weight="fun"
          color="#FFFFFF"
          style={{ textAlign: 'center', textShadowColor: '#EC4899', textShadowRadius: 18 }}>
          {text}
        </T>
      </Animated.View>
    </View>
  );
}

function RhythmMeter({ groove, encore }: { groove: number; encore: number }) {
  return (
    <View style={styles.meter}>
      <T size={13} weight="heavy" color="#FBCFE8">
        RHYTHM
      </T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: GROOVE_MAX }, (_, i) => (
          <Bulb key={`${i}-${encore}`} on={i < groove} />
        ))}
      </View>
    </View>
  );
}

function Bulb({ on }: { on: boolean }) {
  const s = useSharedValue(1);
  useEffect(() => {
    if (on) s.value = withSequence(withSpring(1.5, { damping: 5 }), withSpring(1));
  }, [on, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={style}>
      <Svg width={26} height={26}>
        {on ? <Circle cx={13} cy={13} r={13} fill="#FDE047" opacity={0.35} /> : null}
        <Circle
          cx={13}
          cy={13}
          r={8}
          fill={on ? '#FDE047' : '#4C3D7A'}
          stroke={on ? '#FFFFFF' : '#6D5BA8'}
          strokeWidth={2}
        />
      </Svg>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* The staff: one note per word                                         */
/* ------------------------------------------------------------------ */

function Staff({
  area,
  words,
  tune,
  lit,
  golden,
  active,
  beat,
  unlocked,
  songIx,
}: {
  area: AreaSize;
  words: string[];
  tune: number[];
  lit: number;
  golden: boolean[];
  active: number;
  beat: number;
  unlocked: number;
  songIx: number;
}) {
  const pw = area.width;
  const ph = area.height;
  const gap = Math.min(ph * 0.04, 36); // between staff lines
  const top = ph * 0.16 + gap * 2.4; // top staff line (high notes' stems reach up toward the marquee)
  const left = pw * 0.02;
  const width = pw * 0.96;
  const clefW = gap * 3;
  const step = (width - clefW) / words.length;
  const yFor = (p: number) => top + 4 * gap - (p * gap) / 2;

  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: pw, height: ph }} pointerEvents="none">
      <Svg width={pw} height={top + 6 * gap} style={StyleSheet.absoluteFill}>
        {[0, 1, 2, 3, 4].map((l) => (
          <Line
            key={l}
            x1={left}
            x2={left + width}
            y1={top + l * gap}
            y2={top + l * gap}
            stroke="#E9D5FF"
            strokeWidth={3}
            opacity={0.85}
          />
        ))}
        <Line x1={left} x2={left} y1={top} y2={top + 4 * gap} stroke="#E9D5FF" strokeWidth={4} />
        <Line x1={left + width} x2={left + width} y1={top} y2={top + 4 * gap} stroke="#E9D5FF" strokeWidth={6} />
        {/* A little fish "clef" */}
        <G transform={`translate(${left + gap * 0.4} ${top + gap * 0.6}) scale(${gap / 14})`}>
          <Path d="M2 18 Q14 2 30 18 Q14 32 2 18 Z M30 18 L40 8 V28 Z" fill="#F9A8D4" />
          <Circle cx={9} cy={16} r={2} fill="#4C1D95" />
        </G>
      </Svg>
      {words.map((w, i) => (
        <NoteHead
          key={`${songIx}-${i}`}
          x={left + clefW + step * (i + 0.5)}
          y={yFor(tune[i % tune.length])}
          gap={gap}
          word={w}
          labelY={top + 4 * gap + gap * 1.2}
          state={i < lit ? 'lit' : i === lit ? 'next' : 'later'}
          golden={!!golden[i]}
          color={BAND[i % unlocked].color}
          hop={active === i || active === -2 ? beat : 0}
          labelSize={Math.min(34, (step / Math.max(3, w.length)) * 1.5)}
        />
      ))}
    </View>
  );
}

function NoteHead({
  x,
  y,
  gap,
  word,
  labelY,
  labelSize,
  state,
  golden,
  color,
  hop,
}: {
  x: number;
  y: number;
  gap: number;
  word: string;
  labelY: number;
  labelSize: number;
  state: 'lit' | 'next' | 'later';
  golden: boolean;
  color: string;
  /** Changes whenever this note should hop. */
  hop: number;
}) {
  const jump = useSharedValue(0);
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (hop) {
      jump.value = withSequence(
        withTiming(-gap * 1.4, { duration: 140, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 6 })
      );
    }
  }, [hop, gap, jump]);
  useEffect(() => {
    pulse.value =
      state === 'next'
        ? withRepeat(withSequence(withTiming(1.18, { duration: 420 }), withTiming(1, { duration: 420 })), -1)
        : withSpring(1);
  }, [state, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: jump.value }, { scale: pulse.value }] }));

  const fill = state === 'lit' ? (golden ? '#FACC15' : color) : 'transparent';
  const stroke = state === 'later' ? '#A78BFA' : '#FFFFFF';
  const box = gap * 4;
  return (
    <>
      <Animated.View
        style={[{ position: 'absolute', left: x - box / 2, top: y - box * 0.8, width: box, height: box }, style]}>
        <Svg width={box} height={box} viewBox="0 0 40 40">
          {state === 'lit' ? <Circle cx={18} cy={32} r={10} fill={golden ? '#FDE047' : color} opacity={0.35} /> : null}
          <Line
            x1={25.5}
            y1={31}
            x2={25.5}
            y2={4}
            stroke={stroke}
            strokeWidth={2.2}
            opacity={state === 'later' ? 0.6 : 1}
          />
          {state === 'lit' ? <Path d="M25.5 4 Q34 8 32 16 Q31 11 25.5 10 Z" fill={fill} /> : null}
          <Ellipse
            cx={18}
            cy={32}
            rx={7.6}
            ry={5.6}
            transform="rotate(-20 18 32)"
            fill={fill}
            stroke={stroke}
            strokeWidth={2.4}
            opacity={state === 'later' ? 0.6 : 1}
          />
          {golden && state === 'lit' ? (
            <Polygon
              points="33,22 34.5,25.5 38,26 35.3,28.3 36,32 33,30 30,32 30.7,28.3 28,26 31.5,25.5"
              fill="#FFFFFF"
            />
          ) : null}
        </Svg>
      </Animated.View>
      <View style={{ position: 'absolute', left: x - 120, top: labelY, width: 240, alignItems: 'center' }}>
        <T
          size={labelSize}
          weight="fun"
          color={state === 'next' ? '#FDE047' : state === 'lit' ? '#FFFFFF' : '#C4B5FD'}
          style={{ textShadowColor: '#1E1B4B', textShadowRadius: 6 }}>
          {word}
        </T>
      </View>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* The band                                                             */
/* ------------------------------------------------------------------ */

function Band({ area, unlocked, beat, active }: { area: AreaSize; unlocked: number; beat: number; active: number }) {
  const pw = area.width;
  const ph = area.height;
  const slot = pw / BAND.length;
  const size = Math.min(slot * 0.92, ph * 0.34);
  const baseY = ph - size * 0.18 - 34; // instruments stand on the stage edge, name tags under
  // Which instrument takes this beat: the note's own colour, or everyone on the reprise.
  const lead = active >= 0 ? active % unlocked : -1;
  return (
    <>
      {BAND.map((b, i) => (
        <Instrument
          key={b.id}
          inst={b.id}
          name={b.name}
          color={b.color}
          x={slot * (i + 0.5)}
          y={baseY - size}
          size={size}
          locked={i >= unlocked}
          beat={i < unlocked && (lead === -1 || lead === i) ? beat : 0}
          isNew={i === unlocked - 1 && i > 0}
        />
      ))}
    </>
  );
}

function Instrument({
  inst,
  name,
  color,
  x,
  y,
  size,
  locked,
  beat,
  isNew,
}: {
  inst: Inst;
  name: string;
  color: string;
  x: number;
  y: number;
  size: number;
  locked: boolean;
  beat: number;
  isNew: boolean;
}) {
  const bounce = useSharedValue(0);
  const tilt = useSharedValue(0);
  useEffect(() => {
    if (!beat) return;
    bounce.value = withSequence(withTiming(-size * 0.12, { duration: 110 }), withSpring(0, { damping: 5 }));
    tilt.value = withSequence(withTiming(beat % 2 ? 6 : -6, { duration: 110 }), withSpring(0, { damping: 6 }));
  }, [beat, size, bounce, tilt]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }, { rotate: `${tilt.value}deg` }],
  }));

  return (
    <View style={{ position: 'absolute', left: x - size / 2, top: y, width: size, height: size + 40 }}>
      {!locked ? <Spot size={size} color={color} /> : null}
      <Animated.View
        key={locked ? 'locked' : 'open'}
        entering={locked ? undefined : ZoomIn.springify().damping(8)}
        style={style}>
        <InstrumentArt inst={inst} size={size} locked={locked} />
      </Animated.View>
      {locked ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', height: size }]}>
          <Lock size={size * 0.3} />
        </View>
      ) : null}
      {beat > 0 && !locked ? <FloatingNote key={beat} color={color} size={size} /> : null}
      <View style={{ alignItems: 'center', marginTop: 2 }}>
        <View style={[styles.tag, { backgroundColor: locked ? 'rgba(46,42,85,0.85)' : color }]}>
          <T size={17} weight="heavy" color="#FFFFFF">
            {locked ? '???' : name}
          </T>
        </View>
      </View>
      {isNew ? (
        <Animated.View
          key={`new-${inst}`}
          entering={ZoomIn.delay(200).springify().damping(7)}
          exiting={FadeOut}
          style={[styles.newBadge, { top: -size * 0.02 }]}>
          <T size={16} weight="heavy" color="#4C1D95">
            NEW!
          </T>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** A soft pool of light on the stage under an unlocked instrument. */
function Spot({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Ellipse cx={size / 2} cy={size * 0.93} rx={size * 0.46} ry={size * 0.08} fill={color} opacity={0.35} />
      <Ellipse cx={size / 2} cy={size * 0.93} rx={size * 0.3} ry={size * 0.05} fill="#FFFFFF" opacity={0.3} />
    </Svg>
  );
}

function FloatingNote({ color, size }: { color: string; size: number }) {
  const t = useSharedValue(0);
  const dx = useMemo(() => (Math.random() - 0.5) * size * 0.6, [size]);
  useEffect(() => {
    t.value = withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) });
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.value,
    transform: [{ translateY: -t.value * size * 0.7 }, { translateX: dx * t.value }, { rotate: `${t.value * 30}deg` }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: size / 2 - 22, top: size * 0.1, width: 44, height: 44 }, style]}>
      <Svg width={44} height={44} viewBox="0 0 40 40">
        <Path d="M14 6 L32 2 V28" stroke={color} strokeWidth={3.5} fill="none" />
        <Line x1={14} y1={6} x2={14} y2={32} stroke={color} strokeWidth={3.5} />
        <Ellipse cx={10} cy={32} rx={6} ry={4.5} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />
        <Ellipse cx={28} cy={28} rx={6} ry={4.5} fill={color} stroke="#FFFFFF" strokeWidth={1.5} />
      </Svg>
    </Animated.View>
  );
}

function Lock({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M12 18 V12 a8 8 0 0 1 16 0 V18" stroke="#C4B5FD" strokeWidth={4} fill="none" />
      <Rect x={8} y={17} width={24} height={19} rx={5} fill="#C4B5FD" />
      <Circle cx={20} cy={25} r={3} fill="#4C1D95" />
      <Rect x={18.5} y={26} width={3} height={6} rx={1.5} fill="#4C1D95" />
    </Svg>
  );
}

function InstrumentArt({ inst, size, locked }: { inst: Inst; size: number; locked: boolean }) {
  // Locked instruments are dark silhouettes.
  const c = (color: string) => (locked ? '#2E2A55' : color);
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" opacity={locked ? 0.75 : 1}>
      {inst === 'drums' ? (
        <G>
          {/* Cymbal */}
          <Line x1={98} y1={30} x2={98} y2={112} stroke={c('#94A3B8')} strokeWidth={3} />
          <Ellipse cx={98} cy={30} rx={18} ry={4} fill={c('#FACC15')} />
          {/* Snare */}
          <Rect x={6} y={60} width={30} height={22} rx={4} fill={c('#F8FAFC')} />
          <Ellipse cx={21} cy={60} rx={15} ry={4} fill={c('#E2E8F0')} />
          <Rect x={6} y={64} width={30} height={4} fill={c('#EF4444')} />
          <Line x1={21} y1={82} x2={21} y2={112} stroke={c('#94A3B8')} strokeWidth={3} />
          {/* Bass drum with a fish */}
          <Circle cx={60} cy={78} r={34} fill={c('#B91C1C')} />
          <Circle cx={60} cy={78} r={28} fill={c('#FEF2F2')} />
          <Path d="M44 78 q14 -14 28 0 q-14 12 -28 0 Z M72 78 l10 -8 v16 Z" fill={c('#EF4444')} />
          <Circle cx={50} cy={76} r={2.2} fill={c('#1F2937')} />
          {/* Sticks */}
          <Line x1={30} y1={40} x2={46} y2={58} stroke={c('#D97706')} strokeWidth={4} strokeLinecap="round" />
          <Line x1={76} y1={38} x2={66} y2={56} stroke={c('#D97706')} strokeWidth={4} strokeLinecap="round" />
        </G>
      ) : inst === 'guitar' ? (
        <G transform="rotate(-30 60 60)">
          <Rect x={55} y={4} width={10} height={60} rx={3} fill={c('#92400E')} />
          <Rect x={52} y={0} width={16} height={12} rx={4} fill={c('#1F2937')} />
          <Path d="M60 56 Q36 54 38 76 Q30 92 44 104 Q60 114 76 104 Q90 92 82 76 Q84 54 60 56 Z" fill={c('#F97316')} />
          <Path d="M60 64 Q46 64 48 78 Q42 90 52 96 Q60 100 68 96 Q78 90 72 78 Q74 64 60 64 Z" fill={c('#FDBA74')} />
          <Rect x={52} y={78} width={16} height={5} rx={2} fill={c('#1F2937')} />
          <Rect x={52} y={88} width={16} height={4} rx={2} fill={c('#1F2937')} />
          {[57, 59, 61, 63].map((sx) => (
            <Line key={sx} x1={sx} y1={6} x2={sx} y2={92} stroke={c('#F8FAFC')} strokeWidth={0.8} />
          ))}
        </G>
      ) : inst === 'keys' ? (
        <G>
          <Line x1={30} y1={70} x2={90} y2={114} stroke={c('#475569')} strokeWidth={5} />
          <Line x1={90} y1={70} x2={30} y2={114} stroke={c('#475569')} strokeWidth={5} />
          <Rect x={6} y={48} width={108} height={28} rx={6} fill={c('#7C3AED')} />
          <Rect x={10} y={58} width={100} height={15} rx={2} fill={c('#FFFFFF')} />
          {Array.from({ length: 13 }, (_, i) => (
            <Line key={i} x1={10 + i * 7.7} y1={58} x2={10 + i * 7.7} y2={73} stroke={c('#CBD5E1')} strokeWidth={1} />
          ))}
          {[0, 1, 3, 4, 5, 7, 8, 10, 11].map((k) => (
            <Rect key={k} x={15 + k * 7.7} y={58} width={4.5} height={9} fill={c('#1F2937')} />
          ))}
          <Circle cx={18} cy={53} r={2.5} fill={c('#FDE047')} />
          <Circle cx={26} cy={53} r={2.5} fill={c('#4ADE80')} />
          <Rect x={70} y={51} width={36} height={4} rx={2} fill={c('#C4B5FD')} />
        </G>
      ) : (
        <G>
          <Path
            d="M52 10 Q60 6 62 14 L62 76 Q62 100 80 100 Q96 100 96 82 L96 70 L108 62 L110 70 L104 72 Q108 112 80 112 Q48 112 48 78 L48 18 Z"
            fill={c('#EAB308')}
          />
          <Path d="M96 70 L108 62 L110 70 L104 72 Z" fill={c('#FDE047')} />
          <Rect x={46} y={4} width={10} height={10} rx={3} fill={c('#1F2937')} />
          {[30, 42, 54, 66].map((ky) => (
            <Circle key={ky} cx={56} cy={ky} r={3.4} fill={c('#FEF9C3')} stroke={c('#A16207')} strokeWidth={1} />
          ))}
          <Circle cx={70} cy={96} r={3} fill={c('#FEF9C3')} />
          <Path d="M54 24 Q58 50 56 74" stroke={c('#FEF08A')} strokeWidth={2} fill="none" opacity={0.7} />
        </G>
      )}
    </Svg>
  );
}

/** "Encore!" — five smooth starts set off a burst of light and stars over the stage. */
function EncoreBurst({ width, height }: { width: number; height: number }) {
  const stars = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: width * (0.1 + (0.8 * ((i * 37) % 100)) / 100),
        y: height * (0.15 + (0.5 * ((i * 53) % 100)) / 100),
        d: i * 60,
        c: ['#FDE047', '#F472B6', '#60A5FA', '#4ADE80'][i % 4],
      })),
    [width, height]
  );
  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);
  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(400)}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}>
      {stars.map((s, i) => (
        <Sparkle key={i} x={s.x} y={s.y} delay={s.d} color={s.c} />
      ))}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <EncoreText />
      </View>
    </Animated.View>
  );
}

function EncoreText() {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withSequence(withSpring(1, { damping: 6 }), withDelay(1100, withTiming(0, { duration: 300 })));
  }, [t]);
  const style = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ scale: 0.5 + t.value * 0.7 }] }));
  return (
    <Animated.View style={style}>
      <T size={84} weight="fun" color="#FDE047" style={{ textShadowColor: '#DB2777', textShadowRadius: 24 }}>
        Encore!
      </T>
      <T size={22} weight="heavy" color="#FFFFFF" style={{ textAlign: 'center' }}>
        Five smooth starts in the groove!
      </T>
    </Animated.View>
  );
}

function Sparkle({ x, y, delay, color }: { x: number; y: number; delay: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withSequence(withTiming(1, { duration: 300 }), withTiming(0, { duration: 900 })));
  }, [t, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ scale: 0.4 + t.value }, { rotate: `${t.value * 90}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - 24, top: y - 24 }, style]}>
      <Svg width={48} height={48} viewBox="0 0 40 40">
        <Polygon points="20,0 25,15 40,20 25,25 20,40 15,25 0,20 15,15" fill={color} />
      </Svg>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* The concert: aurora sky, ice stage, curtains, spotlights             */
/* ------------------------------------------------------------------ */

const LIGHTS = ['#F472B6', '#60A5FA', '#FDE047', '#4ADE80', '#A78BFA'];

function ConcertScene({
  area,
  beat,
  playing,
  encore,
}: {
  area: AreaSize;
  beat: number;
  playing: boolean;
  encore: number;
}) {
  const W = area.fullWidth;
  const H = area.fullHeight;
  const stageY = area.y + area.height - Math.min((area.width / BAND.length) * 0.92, area.height * 0.34) * 0.3 - 34;

  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withTiming(1, { duration: 5000, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [wave]);
  const aurora = useAnimatedStyle(() => ({
    opacity: 0.55 + wave.value * 0.35,
    transform: [{ translateX: wave.value * 30 - 15 }],
  }));

  // Spotlights flare on each beat; brighter while a song plays.
  const flare = useSharedValue(0.25);
  useEffect(() => {
    const base = playing ? 0.45 : 0.22;
    flare.value = withSequence(withTiming(base + 0.35, { duration: 90 }), withTiming(base, { duration: 380 }));
  }, [beat, playing, encore, flare]);
  const beams = useAnimatedStyle(() => ({ opacity: flare.value }));

  const stars = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({ x: ((i * 89) % 100) / 100, y: ((i * 47) % 100) / 100, r: 1 + (i % 3) })),
    []
  );
  const color = (k: number) => LIGHTS[(beat + k + encore) % LIGHTS.length];
  const curtain = Math.min(W * 0.035, 44);

  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#0F0B2E', '#2E1065', '#5B21B6']} style={StyleSheet.absoluteFill} />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        {stars.map((s, i) => (
          <Circle key={i} cx={s.x * W} cy={s.y * stageY * 0.8} r={s.r} fill="#FFFFFF" opacity={0.7} />
        ))}
      </Svg>
      {/* Northern lights */}
      <Animated.View style={[StyleSheet.absoluteFill, aurora]}>
        <Svg width={W} height={H}>
          <Path
            d={`M0 ${H * 0.2} Q${W * 0.25} ${H * 0.05} ${W * 0.5} ${H * 0.2} T${W} ${H * 0.16} L${W} ${H * 0.3} Q${W * 0.75} ${H * 0.36} ${W * 0.5} ${H * 0.3} T0 ${H * 0.34} Z`}
            fill="#34D399"
            opacity={0.35}
          />
          <Path
            d={`M0 ${H * 0.3} Q${W * 0.3} ${H * 0.18} ${W * 0.6} ${H * 0.3} T${W} ${H * 0.26} L${W} ${H * 0.36} Q${W * 0.6} ${H * 0.44} ${W * 0.3} ${H * 0.38} T0 ${H * 0.42} Z`}
            fill="#F472B6"
            opacity={0.22}
          />
        </Svg>
      </Animated.View>
      {/* Snowy hills behind the stage */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Path
          d={`M0 ${stageY - 60} Q${W * 0.2} ${stageY - 160} ${W * 0.42} ${stageY - 70} Q${W * 0.65} ${stageY - 190} ${W} ${stageY - 80} V${stageY} H0 Z`}
          fill="#C7D2FE"
          opacity={0.5}
        />
        {/* The ice stage */}
        <Rect x={0} y={stageY} width={W} height={H - stageY} fill="#A5B4FC" />
        <Rect x={0} y={stageY} width={W} height={10} fill="#E0E7FF" />
        {Array.from({ length: Math.ceil(W / 140) + 1 }, (_, i) => (
          <Path
            key={i}
            d={`M${i * 140} ${stageY + 10} L${i * 140 - 60} ${H}`}
            stroke="#818CF8"
            strokeWidth={2}
            opacity={0.6}
          />
        ))}
        {/* Footlights */}
        {Array.from({ length: Math.ceil(W / 70) }, (_, i) => (
          <G key={i}>
            <Circle cx={i * 70 + 35} cy={stageY + 26} r={12} fill={color(i)} opacity={0.3} />
            <Circle cx={i * 70 + 35} cy={stageY + 26} r={6} fill={color(i)} />
          </G>
        ))}
      </Svg>
      {/* Spotlight beams */}
      <Animated.View style={[StyleSheet.absoluteFill, beams]} pointerEvents="none">
        <Svg width={W} height={H}>
          {[0.15, 0.5, 0.85].map((bx, k) => {
            const sx = area.x + area.width * bx;
            const tx = area.x + area.width * (0.2 + k * 0.3);
            return (
              <Polygon
                key={bx}
                points={`${sx - 16},0 ${sx + 16},0 ${tx + 150},${stageY + 40} ${tx - 150},${stageY + 40}`}
                fill={color(k * 2)}
                opacity={0.35}
              />
            );
          })}
        </Svg>
      </Animated.View>
      {/* Curtains + valance */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
        {[0, 1].map((side) => {
          const x0 = side ? W - curtain : 0;
          return (
            <G key={side}>
              <Rect x={x0} y={0} width={curtain} height={H} fill="#9F1239" />
              {[0.25, 0.55, 0.85].map((f) => (
                <Line
                  key={f}
                  x1={x0 + curtain * f}
                  y1={0}
                  x2={x0 + curtain * f}
                  y2={H}
                  stroke="#881337"
                  strokeWidth={curtain * 0.12}
                />
              ))}
            </G>
          );
        })}
        <Path
          d={`M0 0 H${W} V30 ${Array.from({ length: 12 }, (_, i) => `Q${W - (i + 0.5) * (W / 12)} 64 ${W - (i + 1) * (W / 12)} 30`).join(' ')} Z`}
          fill="#BE123C"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  meter: {
    position: 'absolute',
    left: 0,
    width: METER_W - 10,
    top: 0,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: 'rgba(30,27,75,0.6)',
  },
  tag: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 },
  newBadge: {
    position: 'absolute',
    right: 0,
    backgroundColor: '#FDE047',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    transform: [{ rotate: '8deg' }],
  },
});
