// useBraveMic — the one way screens use the microphone (see lib/brave-mic.ts).
//
//   const mic = useBraveMic({ mode: 'targetWord', targetWord: 'penguin', onTargetAttempt, onWord });
//   mic.start(); … mic.stop();
//
// Returns { listening, volume (0–1 SharedValue), wordCount, start, stop, release, permissionDenied }.
// Hold-to-talk (`holdToTalk: true`): start() on press-in, release() on press-out — the mic turns
// off on release and the attempt is judged then.
// The mic is released automatically when the screen unmounts or loses focus.

import { useIsFocused } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  acquireMic,
  BraveMicHandlers,
  BraveMicMode,
  ensureMicPermission,
  finishHeldAttempt,
  isMicListening,
  isMicOwner,
  micVolume,
  newSessionId,
  releaseMic,
  updateMicTarget,
} from '@/lib/brave-mic';

export type UseBraveMicOptions = BraveMicHandlers & {
  mode: BraveMicMode;
  targetWord?: string;
  ageYears?: number;
  holdToTalk?: boolean;
};

export function useBraveMic(options: UseBraveMicOptions) {
  const idRef = useRef(newSessionId());
  const [listening, setListening] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const focused = useIsFocused();

  const optsRef = useRef(options);
  optsRef.current = options;

  // Handlers are read through a ref so callers can pass inline functions.
  const handlers = useRef<BraveMicHandlers>({});
  handlers.current = {
    ...options,
    onWord: (n) => {
      setWordCount(n);
      optsRef.current.onWord?.(n);
    },
    onListeningChange: (on) => {
      setListening(on && isMicOwner(idRef.current));
      optsRef.current.onListeningChange?.(on);
    },
  };

  const start = useCallback(async (targetWord?: string) => {
    const o = optsRef.current;
    const granted = await ensureMicPermission(o.mode);
    setPermissionDenied(!granted);
    if (!granted) return false;
    setWordCount(0);
    acquireMic({
      id: idRef.current,
      mode: o.mode,
      targetWord: targetWord ?? o.targetWord,
      ageYears: o.ageYears,
      holdToTalk: o.holdToTalk,
      handlers,
    });
    setListening(isMicListening() && isMicOwner(idRef.current));
    return true;
  }, []);

  const stop = useCallback(() => {
    releaseMic(idRef.current);
    setListening(false);
  }, []);

  /** Hold-to-talk: the button was let go — stop listening and judge the attempt. */
  const release = useCallback(() => {
    finishHeldAttempt(idRef.current);
    setListening(false);
  }, []);

  // Follow target-word changes while listening.
  useEffect(() => {
    updateMicTarget(idRef.current, options.targetWord);
  }, [options.targetWord]);

  // No mic use off-screen: release when the screen loses focus or unmounts.
  useEffect(() => {
    if (!focused) stop();
  }, [focused, stop]);
  useEffect(() => () => releaseMic(idRef.current), []);

  return { listening, volume: micVolume, wordCount, start, stop, release, permissionDenied };
}
