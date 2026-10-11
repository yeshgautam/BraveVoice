// Mystery Pictures: a 12×12 grid hides a pixel picture. Each color in the paint tray has a word —
// tap a color and say its word, and every square of that color fills in. Paint every color to
// solve the mystery picture and win the badge.

import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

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
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

type Mystery = { name: string; rows: string[]; colors: Record<string, string> };

const MYSTERIES: Mystery[] = [
  {
    name: 'a penguin',
    rows: [
      'SSSSKKKKSSSS',
      'SSSKKKKKKSSS',
      'SSKKWWWWKKSS',
      'SSKWBWWBWKSS',
      'SSKWWOOWWKSS',
      'SKKWWWWWWKKS',
      'KKSWWWWWWSKK',
      'SSSWWWWWWSSS',
      'SSSKWWWWKSSS',
      'SSSSKKKKSSSS',
      'SSSOOSSOOSSS',
      'GGGGGGGGGGGG',
    ],
    colors: { S: '#7DD3FC', K: '#2F3B63', W: '#FFFFFF', B: '#111827', O: '#FF9F1C', G: '#DBEAFE' },
  },
  {
    name: 'a rocket',
    rows: [
      'SSSSSRRSSSSS',
      'SSSSRRRRSSSS',
      'SSSSWWWWSSSS',
      'SSSWWBBWWSSS',
      'SSSWBBBBWSSS',
      'SSSWWBBWWSSS',
      'SSSWWWWWWSSS',
      'SSRWWWWWWRSS',
      'SRRWWWWWWRRS',
      'SRRSWWWWSRRS',
      'SSSSYOOYSSSS',
      'SSSSSYYSSSSS',
    ],
    colors: { S: '#312E81', R: '#E5484D', W: '#F1F5F9', B: '#38BDF8', Y: '#FACC15', O: '#F97316' },
  },
  {
    name: 'a heart',
    rows: [
      'PPPPPPPPPPPP',
      'PPRRRPPRRRPP',
      'PRRWRRRRRRRP',
      'PRWWRRRRRRRP',
      'PRRRRRRRRRRP',
      'PRRRRRRRRRRP',
      'PPRRRRRRRRPP',
      'PPPRRRRRRPPP',
      'PPPPRRRRPPPP',
      'PPPPPRRPPPPP',
      'YPPPPPPPPPPY',
      'YYPPPPPPPPYY',
    ],
    colors: { P: '#FBCFE8', R: '#E5484D', W: '#FFFFFF', Y: '#FACC15' },
  },
  {
    name: 'a fish',
    rows: [
      'SSSSSSSSSSSS',
      'SSSSSOOOSSSS',
      'SSSSOOOOOSSS',
      'SOSOOOOOOOSS',
      'SOOOWBOOOYOS',
      'SOOOOOOOYOOS',
      'SOOOOOOOOYOS',
      'SOSOOOOOOOSS',
      'SSSSOOOOOSSS',
      'SSSSSOOOSSSS',
      'GSSSSSSSSSGS',
      'GGSSSGSSSGGG',
    ],
    colors: { S: '#38BDF8', O: '#F97316', W: '#FFFFFF', B: '#111827', Y: '#FDE047', G: '#22A55B' },
  },
];

function setup(m: Mystery) {
  const keys = Object.keys(m.colors);
  const words = pickWords(keys.length);
  return keys.map((k, i) => ({
    key: k,
    color: m.colors[k],
    word: words[i],
    count: m.rows.join('').split(k).length - 1,
  }));
}

export default function MysteryPictures({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Tap a paint color and say its word!');
  const [mystery, setMystery] = useState<Mystery>(() => pick(MYSTERIES));
  const [paints, setPaints] = useState(() => setup(mystery));
  const [painted, setPainted] = useState<string[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const done = painted.length === paints.length;
  const indexOf = useMemo(() => Object.fromEntries(paints.map((p, i) => [p.key, i + 1])), [paints]);

  const reset = useCallback(() => {
    const m = pick(MYSTERIES.filter((x) => x !== mystery));
    setMystery(m);
    setPaints(setup(m));
    setPainted([]);
    setSel(null);
    setWon(false);
    fin.say('A new mystery! What could it be?', 'thinking');
  }, [fin, mystery]);

  const onResult = (said: boolean) => {
    if (!sel) return;
    if (!said) return fin.retry();
    const next = [...painted, sel];
    setPainted(next);
    setSel(null);
    if (next.length === paints.length) {
      fin.cheer(`It's ${mystery.name}!`);
      setTimeout(() => setWon(true), 1800);
    } else
      fin.cheer(next.length >= paints.length - 1 ? 'Almost there! What do you think it is?' : 'Splash! More colors!');
  };

  const grid = Math.min(area.height - 130, area.width - 20, 620);
  const cell = grid / 12;
  const selPaint = paints.find((p) => p.key === sel);

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${painted.length} / ${paints.length}`}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={selPaint ? selPaint.word : null}
            enabled={!done}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'Mystery solved!' : 'Tap a paint color!'}
          />
        )
      }>
      <View style={{ alignItems: 'center', gap: 16 }}>
        <View style={[styles.canvas, { width: grid + 16, height: grid + 16 }]}>
          {mystery.rows.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {row.split('').map((k, c) => {
                const on = painted.includes(k);
                const order = painted.indexOf(k);
                return (
                  <View key={c} style={[styles.cell, { width: cell, height: cell }]}>
                    {on ? (
                      <Animated.View
                        key={`${mystery.name}-${order}`}
                        entering={ZoomIn.delay((r + c) * 18)
                          .springify()
                          .damping(12)}
                        style={{ width: cell, height: cell, backgroundColor: mystery.colors[k] }}
                      />
                    ) : (
                      <T size={cell * 0.38} weight="bold" color={sel === k ? '#E8724A' : '#94A3B8'}>
                        {indexOf[k]}
                      </T>
                    )}
                  </View>
                );
              })}
            </View>
          ))}
          {done ? (
            <Animated.View entering={FadeInDown.delay(900).springify()} style={styles.solved}>
              <T size={26} weight="fun" color="#4338CA">
                {mystery.name}!
              </T>
            </Animated.View>
          ) : null}
        </View>

        <View style={styles.tray}>
          {paints.map((p, i) => {
            const isDone = painted.includes(p.key);
            const on = sel === p.key;
            return (
              <Bouncy
                key={p.key}
                waitForFlip={false}
                disabled={isDone || voice.listening}
                onPress={() => setSel(p.key)}
                accessibilityLabel={`Color ${i + 1}, ${p.word}`}>
                <View style={[styles.paint, on && styles.paintOn, isDone && { opacity: 0.5 }]}>
                  <View style={[styles.blob, { backgroundColor: p.color }]}>
                    {isDone ? (
                      <Icon
                        name="check"
                        size={20}
                        color={p.key === 'W' || p.key === 'P' || p.key === 'G' || p.key === 'Y' ? '#1F2433' : '#FFFFFF'}
                        strokeWidth={3}
                      />
                    ) : (
                      <T
                        size={16}
                        weight="fun"
                        color={
                          p.key === 'W' || p.key === 'P' || p.key === 'G' || p.key === 'Y' ? '#1F2433' : '#FFFFFF'
                        }>
                        {i + 1}
                      </T>
                    )}
                  </View>
                  <T size={18} weight="title" color={on ? '#FFFFFF' : '#1F2433'}>
                    {p.word}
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

const styles = StyleSheet.create({
  canvas: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 8,
    shadowColor: '#312E81',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  solved: {
    position: 'absolute',
    bottom: -18,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderWidth: 3,
    borderColor: '#A5B4FC',
  },
  tray: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', maxWidth: 760 },
  paint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 64,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(67,56,202,0.18)',
  },
  paintOn: { backgroundColor: '#E8724A', borderColor: '#E8724A' },
  blob: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.12)',
  },
});
