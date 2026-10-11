// Screen hook: Fin says `key` each time the screen comes into focus (and stops if you leave
// mid-line). Playback, queueing around the mic, mute and lip-sync all live in lib/fin-voice.

import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { finJaw, finSpeak, finStopIf, FinLineKey } from '@/lib/fin-voice';

export type { FinLineKey } from '@/lib/fin-voice';

export function useFinLine(key: FinLineKey, { delayMs = 450 } = {}) {
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(() => finSpeak(key), delayMs);
      return () => {
        clearTimeout(t);
        finStopIf(key);
      };
    }, [key, delayMs])
  );
  return { jaw: finJaw };
}
