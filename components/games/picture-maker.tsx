// Picture Maker: design your own scene. The sticker tray has 8 stickers, each locked with a word —
// tap a sticker and say its word to earn it, then tap anywhere on the scene to stick it there
// (it bounces into place). Place all 8 stickers to finish your picture and win the badge.

import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { BounceIn, FadeIn, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { Bouncy } from '@/components/app/glass';
import { Icon, T } from '@/components/app/ui';
import {
  GameStage,
  MicButton,
  PermissionNote,
  pick,
  useAreaSize,
  useFinMood,
  useSayWord,
} from '@/components/games/kit';
import { Pic, SmallPic } from '@/components/games/picture-art';
import { GameInfo } from '@/constants/games';
import { shuffle } from '@/lib/game-words';

const COUNT = 8;
const STICKERS: { pic: SmallPic; word: string }[] = [
  { pic: 'sun', word: 'sun' },
  { pic: 'cloud', word: 'cloud' },
  { pic: 'tree', word: 'tree' },
  { pic: 'house', word: 'house' },
  { pic: 'boat', word: 'boat' },
  { pic: 'kite', word: 'kite' },
  { pic: 'flower', word: 'flower' },
  { pic: 'rainbow', word: 'rainbow' },
  { pic: 'balloon', word: 'balloon' },
  { pic: 'whale', word: 'whale' },
  { pic: 'star', word: 'star' },
  { pic: 'heart', word: 'heart' },
  { pic: 'penguin', word: 'penguin' },
  { pic: 'seal', word: 'seal' },
  { pic: 'crab', word: 'crab' },
  { pic: 'fish', word: 'fish' },
];

type Scene = 'beach' | 'meadow';
type Placed = { pic: SmallPic; x: number; y: number; size: number; tilt: number };

export default function PictureMaker({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Earn a sticker by saying its word!');
  const [scene, setScene] = useState<Scene>('beach');
  const [tray, setTray] = useState(() => shuffle(STICKERS).slice(0, COUNT));
  const [earned, setEarned] = useState<boolean[]>(Array(COUNT).fill(false));
  const [used, setUsed] = useState<boolean[]>(Array(COUNT).fill(false));
  const [asking, setAsking] = useState<number | null>(null);
  const [holding, setHolding] = useState<number | null>(null);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [won, setWon] = useState(false);

  const reset = useCallback(() => {
    setScene((s) => (s === 'beach' ? 'meadow' : 'beach'));
    setTray(shuffle(STICKERS).slice(0, COUNT));
    setEarned(Array(COUNT).fill(false));
    setUsed(Array(COUNT).fill(false));
    setAsking(null);
    setHolding(null);
    setPlaced([]);
    setWon(false);
    fin.say("A brand new scene! Let's decorate.", 'wave');
  }, [fin]);

  const tapSticker = (i: number) => {
    if (used[i]) return;
    if (earned[i]) {
      setHolding(i);
      setAsking(null);
      fin.say('Now tap the picture to stick it!', 'lookAt');
    } else setAsking(i);
  };

  const onResult = (said: boolean) => {
    if (asking === null) return;
    if (!said) return fin.retry();
    setEarned((e) => e.map((x, i) => x || i === asking));
    setHolding(asking);
    setAsking(null);
    fin.cheer('You earned it! Tap the picture to stick it.');
  };

  const sceneW = Math.min(area.width - 10, (area.height - 150) * 1.6, 960);
  const sceneH = sceneW / 1.6;

  const place = (x: number, y: number) => {
    if (holding === null) {
      return fin.say(
        earned.some((e, i) => e && !used[i]) ? 'Tap your sticker first!' : 'Earn a sticker first — tap one below!',
        'encourage'
      );
    }
    const size = Math.max(70, sceneW * (0.11 + Math.random() * 0.05));
    const next = [
      ...placed,
      { pic: tray[holding].pic, x: x - size / 2, y: y - size / 2, size, tilt: -10 + Math.random() * 20 },
    ];
    setPlaced(next);
    setUsed((u) => u.map((v, i) => v || i === holding));
    setHolding(null);
    if (next.length >= COUNT) {
      fin.cheer('What a masterpiece!');
      setTimeout(() => setWon(true), 1200);
    } else fin.cheer(pick(['Perfect spot!', 'So pretty!', 'Love it!', 'Great idea!']));
  };

  const trayW = Math.min(sceneW, 900);
  const stickerW = Math.min(104, (trayW - 16 * 2 - 10 * (COUNT - 1)) / COUNT);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${placed.length} / ${COUNT}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={asking !== null ? tray[asking].word : null}
            enabled={!won}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={holding !== null ? 'Tap the picture!' : 'Tap a sticker!'}
          />
        )
      }>
      <View style={{ alignItems: 'center', gap: 14 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Scene — tap to place your sticker"
          onPress={(e) => place(e.nativeEvent.locationX, e.nativeEvent.locationY)}
          style={[styles.scene, { width: sceneW, height: sceneH }, holding !== null && styles.sceneReady]}>
          <Backdrop scene={scene} w={sceneW} h={sceneH} />
          {placed.map((p, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              entering={BounceIn.duration(650)}
              style={{ position: 'absolute', left: p.x, top: p.y, transform: [{ rotate: `${p.tilt}deg` }] }}>
              <Pic name={p.pic} size={p.size} />
            </Animated.View>
          ))}
          {holding !== null ? (
            <Animated.View entering={FadeIn} pointerEvents="none" style={styles.hint}>
              <Icon name="star" size={18} color="#FFFFFF" strokeWidth={2.4} />
              <T size={15} weight="heavy" color="#FFFFFF">
                Tap anywhere to stick your {tray[holding].word}!
              </T>
            </Animated.View>
          ) : null}
        </Pressable>

        <View style={[styles.tray, { width: trayW }]}>
          {tray.map((s, i) => {
            const on = asking === i || holding === i;
            return (
              <Bouncy
                key={`${s.pic}-${i}`}
                waitForFlip={false}
                disabled={used[i] || voice.listening}
                onPress={() => tapSticker(i)}
                accessibilityLabel={earned[i] ? s.word : `Earn ${s.word}`}>
                <View
                  style={[
                    styles.sticker,
                    { width: stickerW, height: stickerW + 26 },
                    on && styles.stickerOn,
                    used[i] && { opacity: 0.3 },
                  ]}>
                  <View style={{ opacity: earned[i] ? 1 : 0.35 }}>
                    <Pic name={s.pic} size={stickerW * 0.66} />
                  </View>
                  {!earned[i] ? (
                    <View style={styles.lock}>
                      <Icon name="lock" size={14} color="#FFFFFF" strokeWidth={2.8} />
                    </View>
                  ) : used[i] ? (
                    <Animated.View entering={ZoomIn} style={[styles.lock, { backgroundColor: '#22A55B' }]}>
                      <Icon name="check" size={14} color="#FFFFFF" strokeWidth={3} />
                    </Animated.View>
                  ) : null}
                  <T
                    size={Math.min(15, stickerW / 6)}
                    weight="title"
                    color={on ? '#FFFFFF' : '#1F2433'}
                    numberOfLines={1}>
                    {s.word}
                  </T>
                </View>
              </Bouncy>
            );
          })}
        </View>
      </View>
    </GameStage>
  );
}

function Backdrop({ scene, w, h }: { scene: Scene; w: number; h: number }) {
  if (scene === 'beach') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <LinearGradient colors={['#7DD3FC', '#E0F2FE']} style={StyleSheet.absoluteFill} />
        <Svg width={w} height={h} viewBox="0 0 400 250" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
          <Path d="M0 130 Q100 118 200 130 T400 130 L400 250 L0 250 Z" fill="#38BDF8" />
          <Path
            d="M0 150 Q50 142 100 150 T200 150 T300 150 T400 150"
            stroke="#E0F2FE"
            strokeWidth={3}
            fill="none"
            opacity={0.7}
          />
          <Path d="M0 180 C80 166 160 186 240 176 C300 168 360 178 400 172 L400 250 L0 250 Z" fill="#FDE68A" />
          {[
            [40, 220],
            [140, 232],
            [300, 214],
            [360, 236],
          ].map(([x, y]) => (
            <Ellipse key={`${x}`} cx={x} cy={y} rx={6} ry={3} fill="#F2C94C" />
          ))}
        </Svg>
      </View>
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#BAE6FD', '#F0F9FF']} style={StyleSheet.absoluteFill} />
      <Svg width={w} height={h} viewBox="0 0 400 250" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Path d="M0 140 C80 110 150 130 220 120 C290 110 350 128 400 118 L400 250 L0 250 Z" fill="#86EFAC" />
        <Path d="M0 180 C90 160 180 176 260 168 C330 162 370 172 400 168 L400 250 L0 250 Z" fill="#4ADE80" />
        {[
          [30, 200, '#F472B6'],
          [90, 226, '#FACC15'],
          [180, 210, '#FFFFFF'],
          [260, 232, '#F472B6'],
          [350, 206, '#FACC15'],
        ].map(([x, y, c]) => (
          <Circle key={`${x}`} cx={x as number} cy={y as number} r={4} fill={c as string} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 5,
    borderColor: '#FFFFFF',
    shadowColor: '#1A1F3A',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  sceneReady: { borderColor: '#E8724A' },
  hint: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(232,114,74,0.92)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  tray: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 26,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  sticker: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 2,
    borderColor: 'rgba(26,111,168,0.15)',
  },
  stickerOn: { backgroundColor: '#E8724A', borderColor: '#E8724A' },
  lock: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
