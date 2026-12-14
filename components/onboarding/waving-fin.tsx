// Fin, the BraveVoice mascot. Thin wrapper over the shared character engine
// (components/characters/character.tsx) that keeps the onboarding API: `pose` maps to a character
// action, and his mouth/bob follow his live voice (lib/fin-voice) unless a jaw is passed in.
// The square canvas matches assets/images/splash-fin.png (art 860/1024 of the height, centered),
// so the launch screen hands off from the native splash without a jump.

import { SharedValue } from 'react-native-reanimated';

import { ART_H, ART_W } from '@/components/characters/art';
import { Character, CharacterAction } from '@/components/characters/character';
import type { OutfitSpec } from '@/components/characters/outfits';
import { finBob, finJaw } from '@/lib/fin-voice';

export const FIN_ART_HEIGHT = 860 / 1024;
export const FIN_ART_ASPECT = ART_W / ART_H;

export type FinPose = 'wave' | 'idle' | 'clap' | 'shy' | 'hooray' | 'dance' | CharacterAction;

const POSE_ACTION: Record<string, CharacterAction> = { shy: 'eyesCovered', hooray: 'cheer' };

export function WavingFin({
  size,
  still = false,
  jaw,
  pose = 'wave',
  routine,
  outfit,
}: {
  /** Canvas size in points (square). */
  size: number;
  still?: boolean;
  /** Lower-jaw scale override; defaults to Fin's live voice. 1 = resting smile. */
  jaw?: SharedValue<number>;
  pose?: FinPose;
  /** Keep busy: cycle through these actions. */
  routine?: CharacterAction[];
  /** Optional dressed look (e.g. the player's equipped Fin's Closet outfit). Omit for default Fin. */
  outfit?: OutfitSpec;
}) {
  const action = (POSE_ACTION[pose] ?? pose) as CharacterAction;
  return (
    <Character kind="fin" size={size} action={action} routine={routine} still={still} jaw={jaw ?? finJaw} bob={finBob} outfit={outfit} />
  );
}
