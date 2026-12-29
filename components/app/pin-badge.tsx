// A single BraveVoice pin — a hexagon "gem" badge in our theme. Renders the pin's custom artwork
// (image) when present, else the real Fin or a vector glyph. Uncollected pins are shown as a
// light-grey silhouette (no lock) so kids can see what there is to earn.

import { Image, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Polygon, Stop } from 'react-native-svg';

import { Icon, T } from '@/components/app/ui';
import { Character } from '@/components/characters/character';
import { CANDY, useAppTheme } from '@/constants/app-theme';
import type { PinView } from '@/content/pins';

const HEX_POINTS = '50,2 94,26 94,74 50,98 6,74 6,26';

function Hexagon({ size, colors, id }: { size: number; colors: readonly [string, string]; id: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <SvgGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors[0]} />
          <Stop offset="1" stopColor={colors[1]} />
        </SvgGradient>
      </Defs>
      <Polygon points={HEX_POINTS} fill={`url(#${id})`} stroke="#FFFFFF" strokeWidth={5} strokeLinejoin="round" />
    </Svg>
  );
}

export function PinBadge({ pin, size = 72, showLabel = true }: { pin: PinView; size?: number; showLabel?: boolean }) {
  const t = useAppTheme();
  const earned = pin.earned;
  const colors = earned ? CANDY[pin.color] : (['#D7DBE3', '#AEB4C0'] as const);
  const inner = size * 0.54;

  return (
    <View style={{ alignItems: 'center', gap: 7, width: size + 8 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {pin.image ? (
          // Custom illustrated badge: the artwork IS the whole badge (its own gem frame + emblem),
          // so render it filling the footprint. Uncollected = flat light-grey silhouette (no lock).
          <Image
            source={pin.image}
            style={{ width: size, height: size, ...(earned ? {} : { tintColor: '#DCE0E8', opacity: 0.9 }) }}
            resizeMode="contain"
          />
        ) : (
          <>
            <Hexagon size={size} colors={colors} id={`hex-${pin.key}`} />
            <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center', opacity: earned ? 1 : 0.9 }}>
              {pin.fin ? (
                <Character kind="fin" size={inner * 1.5} action="idle" still />
              ) : (
                <Icon name={pin.icon ?? 'star'} size={inner} color="#FFFFFF" strokeWidth={2.4} fill />
              )}
            </View>
          </>
        )}
      </View>
      {showLabel ? (
        <T size={12} weight="bold" numberOfLines={2} color={earned ? t.text : t.subtext} style={{ textAlign: 'center' }}>
          {pin.label}
        </T>
      ) : null}
    </View>
  );
}
