// Dot-to-Dot — numbered dots wait to be joined. Say a word (with your strategy) to draw the line to
// the next dot. Connect them all and the picture closes up. Each line is one brave attempt.

import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

import { T } from '@/components/app/ui';
import { GameStage, MicButton, PermissionNote, useAreaSize, useFinMood, useSayWord } from '@/components/games/kit';
import { GameInfo } from '@/constants/games';
import { pickWords } from '@/lib/game-words';

type Pt = { x: number; y: number };
type Shape = { name: string; pts: Pt[]; color: string };

const star = Array.from({ length: 10 }, (_, i) => {
  const ang = -Math.PI / 2 + (i * Math.PI) / 5;
  const rad = i % 2 === 0 ? 0.44 : 0.19;
  return { x: 0.5 + rad * Math.cos(ang), y: 0.5 + rad * Math.sin(ang) };
});

const SHAPES: Shape[] = [
  { name: 'a star', pts: star, color: '#F5B301' },
  {
    name: 'a house',
    pts: [
      { x: 0.22, y: 0.88 },
      { x: 0.22, y: 0.46 },
      { x: 0.5, y: 0.2 },
      { x: 0.78, y: 0.46 },
      { x: 0.78, y: 0.88 },
    ],
    color: '#E5484D',
  },
  {
    name: 'a boat',
    pts: [
      { x: 0.15, y: 0.6 },
      { x: 0.85, y: 0.6 },
      { x: 0.72, y: 0.82 },
      { x: 0.28, y: 0.82 },
    ],
    color: '#3B82F6',
  },
];

export default function DotToDot({ game }: { game: GameInfo }) {
  const area = useAreaSize();
  const voice = useSayWord();
  const fin = useFinMood('Say the word to join the dots!');
  const [shapeIdx, setShapeIdx] = useState(0);
  const shape = SHAPES[shapeIdx % SHAPES.length];
  const [connected, setConnected] = useState(1); // dot 1 is the start
  const [words, setWords] = useState(() => pickWords(14));
  const [won, setWon] = useState(false);

  const size = Math.min(area.width * 0.82, area.height * 0.66, 520);
  const px = useMemo(() => shape.pts.map((p) => ({ x: p.x * size, y: p.y * size })), [shape, size]);
  const total = shape.pts.length;
  const done = connected >= total;
  const word = words[connected % words.length];

  const reset = useCallback(() => {
    setShapeIdx((i) => (i + 1) % SHAPES.length);
    setConnected(1);
    setWords(pickWords(14));
    setWon(false);
    fin.say('A new one!', 'wave');
  }, [fin]);

  const onResult = (said: boolean) => {
    if (!said) return fin.retry();
    const n = connected + 1;
    setConnected(n);
    if (n >= total) {
      fin.cheer(`It's ${shape.name}!`);
      setTimeout(() => setWon(true), 700);
    } else fin.cheer('Join!');
  };

  return (
    <GameStage
      game={game}
      mood={fin.mood}
      won={won}
      onPlayAgain={reset}
      progress={`${connected} / ${total}`}
      scene={<LinearGradient colors={['#EAF6FF', '#F7F8FC', '#FFF7E8']} style={StyleSheet.absoluteFill} />}
      mic={
        voice.denied ? (
          <PermissionNote />
        ) : (
          <MicButton
            word={done ? null : word}
            enabled={!done}
            say={voice.say}
            listening={voice.listening}
            onResult={onResult}
            hint={done ? 'Done!' : 'Say it to join!'}
          />
        )
      }>
      <View style={{ width: area.width, height: area.height, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Svg width={size} height={size}>
          {done ? <Polygon points={px.map((p) => `${p.x},${p.y}`).join(' ')} fill={`${shape.color}33`} /> : null}
          {/* drawn segments */}
          {px.map((p, i) => {
            if (i === 0) return null;
            if (i >= connected) return null;
            const a = px[i - 1];
            return <Line key={`l${i}`} x1={a.x} y1={a.y} x2={p.x} y2={p.y} stroke={shape.color} strokeWidth={5} strokeLinecap="round" />;
          })}
          {/* closing segment */}
          {done ? (
            <Line x1={px[total - 1].x} y1={px[total - 1].y} x2={px[0].x} y2={px[0].y} stroke={shape.color} strokeWidth={5} strokeLinecap="round" />
          ) : null}
          {/* dots */}
          {px.map((p, i) => {
            const reached = i < connected;
            const isNext = i === connected;
            return (
              <React.Fragment key={`d${i}`}>
                <Circle cx={p.x} cy={p.y} r={isNext ? 15 : 11} fill={reached ? shape.color : '#FFFFFF'} stroke={isNext ? '#1A6FA8' : '#94A3B8'} strokeWidth={isNext ? 4 : 2} />
                <SvgText x={p.x} y={p.y + 5} fontSize={14} fontWeight="bold" fill={reached ? '#FFFFFF' : '#64748B'} textAnchor="middle">
                  {i + 1}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
        <Animated.View key={done ? 'done' : connected} entering={done ? ZoomIn.springify() : undefined}>
          <T size={done ? 22 : 17} weight={done ? 'fun' : 'bold'} color={done ? '#1A6FA8' : '#5A6B86'}>
            {done ? `It's ${shape.name}! 🎉` : 'Join the next dot!'}
          </T>
        </Animated.View>
      </View>
    </GameStage>
  );
}
