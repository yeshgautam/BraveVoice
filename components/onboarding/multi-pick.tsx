// Layout for the multi-select Speech Focus step. There is no mockup for it, so it reuses the
// designed screens' system: white bubble title, Fin in a corner, white rounded cards with a
// soft-tinted icon chip, and the same Continue / Back.
// Landscape = 2×2 grid, portrait = one stacked column.

import { Href, useRouter } from 'expo-router';
import { View } from 'react-native';

import {
  Bubble,
  Decor,
  DText,
  FinArt,
  OnboardingCanvas,
  GaugeIcon,
  TextLink,
  TypeIcon,
  useBox,
  useCanvas,
  WavesIcon,
  WindIcon,
} from '@/components/onboarding/design-kit';
import { FinLineKey, useFinLine } from '@/components/onboarding/fin-voice';
import { RunawayButton, SpinSelectCard } from '@/components/onboarding/onboarding-animations';
import { BV, OnboardingStep, PickIcon, PickOption } from '@/constants/onboarding-theme';

const DECOR: { land: Decor[]; port: Decor[] } = {
  land: [
    { t: 'circle', x: 150, y: 170, r: 290 },
    { t: 'circle', x: 1880, y: 1380, r: 360 },
    { t: 'star', x: 1820, y: 330, size: 65, color: BV.gold, rot: 10 },
    { t: 'dot', x: 1905, y: 760, d: 40, color: BV.success },
    { t: 'star', x: 150, y: 720, size: 55, color: BV.purple, rot: -10 },
    { t: 'dot', x: 1700, y: 1250, d: 36, color: BV.coral },
  ],
  port: [
    { t: 'circle', x: 120, y: 190, r: 280 },
    { t: 'circle', x: 1400, y: 1840, r: 340 },
    { t: 'star', x: 1380, y: 470, size: 60, color: BV.gold, rot: 10 },
    { t: 'dot', x: 95, y: 1010, d: 40, color: BV.coral },
    { t: 'star', x: 1420, y: 1400, size: 55, color: BV.purple, rot: -10 },
  ],
};

const GLYPHS = { wind: WindIcon, type: TypeIcon, waves: WavesIcon, gauge: GaugeIcon } as const;

function PickGlyph({ icon, size, color }: { icon: PickIcon; size: number; color: string }) {
  const Icon = GLYPHS[icon];
  return <Icon size={size} color={color} strokeWidth={2.2} />;
}

/** Mix a hex color toward white — icon chip fill for each card's accent. */
function soft(hex: string, amount = 0.86): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

export function MultiPickScreen(props: {
  step: OnboardingStep;
  title: string;
  subtitle: string;
  options: PickOption[];
  selected: string[];
  onToggle: (value: string) => void;
  next: Href;
  line: FinLineKey;
}) {
  return (
    <OnboardingCanvas step={props.step} decor={DECOR}>
      <MultiPickBody {...props} />
    </OnboardingCanvas>
  );
}

function MultiPickBody({
  title,
  subtitle,
  options,
  selected,
  onToggle,
  next,
  line,
}: {
  title: string;
  subtitle: string;
  options: PickOption[];
  selected: string[];
  onToggle: (value: string) => void;
  next: Href;
  line: FinLineKey;
}) {
  const router = useRouter();
  const { landscape, s } = useCanvas();
  const box = useBox();
  const { jaw } = useFinLine(line);

  const L = landscape
    ? {
        width: 2000,
        bubble: { x: 400, y: 175, w: 1200, h: 165 },
        sub: { x: 330, y: 362, w: 1340, h: 100 },
        cards: options.map((_, i) => ({ x: 330 + (i % 2) * 690, y: 485 + Math.floor(i / 2) * 330 })),
        card: { w: 650, h: 300 },
        chip: { cx: 130, cy: 150, d: 140 },
        text: { x: 235, w: 380, title: 118, blurb: 182 },
        fin: { cx: 175, bottom: 1385, w: 214 },
        button: { x: 685, y: 1215, w: 630, h: 143 },
        back: 1415,
        cx: 1000,
      }
    : {
        width: 1500,
        bubble: { x: 165, y: 225, w: 1170, h: 175 },
        sub: { x: 165, y: 420, w: 1170, h: 110 },
        cards: options.map((_, i) => ({ x: 165, y: 560 + i * 255 })),
        card: { w: 1170, h: 230 },
        chip: { cx: 125, cy: 115, d: 140 },
        text: { x: 235, w: 860, title: 88, blurb: 150 },
        fin: { cx: 160, bottom: 1890, w: 192 },
        button: { x: 435, y: 1640, w: 628, h: 155 },
        back: 1862,
        cx: 750,
      };

  return (
    <>
      <Bubble {...L.bubble} text={title} />
      <View style={box(L.sub.x, L.sub.y, L.sub.w, L.sub.h)}>
        <DText size={34} color={BV.body} align="center" lineHeight={44}>
          {subtitle}
        </DText>
      </View>

      {options.map((o, i) => {
        const isOn = selected.includes(o.value);
        return (
          <SpinSelectCard
            key={o.value}
            x={L.cards[i].x}
            y={L.cards[i].y}
            w={L.card.w}
            h={L.card.h}
            radius={60}
            multi
            glow
            accent={o.accent}
            label={`${o.title}. ${o.blurb}`}
            selected={isOn}
            onPress={() => onToggle(o.value)}
            check={{ dx: -50, dy: 46 }}>
            <View
              style={[
                box(L.chip.cx - L.chip.d / 2, L.chip.cy - L.chip.d / 2, L.chip.d, L.chip.d),
                {
                  borderRadius: L.chip.d * s,
                  backgroundColor: soft(o.accent),
                  alignItems: 'center',
                  justifyContent: 'center',
                },
              ]}>
              <PickGlyph icon={o.icon} size={78 * s} color={o.accent} />
            </View>
            <View style={box(L.text.x, L.text.title - 40, L.text.w, 80)}>
              <DText size={54} font="title" numberOfLines={1}>
                {o.title}
              </DText>
            </View>
            <View style={box(L.text.x, L.text.blurb - 28, L.text.w, 100)}>
              <DText size={31} color={BV.subtext} lineHeight={38}>
                {o.blurb}
              </DText>
            </View>
          </SpinSelectCard>
        );
      })}

      <FinArt pose="idle" cx={L.fin.cx} bottom={L.fin.bottom} width={L.fin.w} jaw={jaw} />
      <RunawayButton
        label="Continue"
        isValid={selected.length > 0}
        onValidPress={() => router.push(next)}
        hint="Pick at least one!"
        {...L.button}
      />
      <TextLink label="Back" onPress={() => router.back()} cx={L.cx} cy={L.back} />
    </>
  );
}
