import { createContext, ReactNode, useContext, useState } from 'react';

import {
  getClassCode as getStoredClassCode,
  setClassCode as setStoredClassCode,
  getUsername as getStoredUsername,
  setUsername as setStoredUsername,
} from '@/lib/session-sync/student-identity';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

const THERAPIST_NAME_KEY = 'therapistName';

export type OnboardingRole = 'child' | 'parent' | 'therapist';
export type OnboardingMode = 'young' | 'older';
/** Pending grown-up sign-in/up from the onboarding screens. For signup we carry the password in
 *  memory just until who-are-you creates the real account. */
export type OnboardingAuthSession = { kind: 'login' | 'signup'; username: string; password?: string };

type OnboardingState = {
  role: OnboardingRole | null;
  username: string;
  mode: OnboardingMode | null;
  classCode: string;
  therapistName: string | null;
  /** Child's age (4–12) from onboarding — only used to suggest Little/Big Voices mode. */
  age: number | null;
  /** Speech types the child is practicing (FOCUS_OPTIONS values in onboarding-theme). */
  focuses: string[];
  authSession: OnboardingAuthSession | null;
};

type OnboardingContextValue = OnboardingState & {
  setRole: (role: OnboardingRole) => void;
  setUsername: (username: string) => void;
  setMode: (mode: OnboardingMode) => void;
  setClassCode: (code: string) => void;
  connectToTherapist: (code: string, resolvedTherapistName?: string) => void;
  resetOnboarding: () => void;
  setAge: (age: number | null) => void;
  toggleFocus: (focus: string) => void;
  setAuthSession: (session: OnboardingAuthSession | null) => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<OnboardingRole | null>(null);
  const [username, setUsernameState] = useState(getStoredUsername);
  const [mode, setMode] = useState<OnboardingMode | null>(null);
  const [classCode, setClassCode] = useState(getStoredClassCode);
  const [therapistName, setTherapistName] = useState<string | null>(() => getIdentityValue(THERAPIST_NAME_KEY) || null);
  const [age, setAge] = useState<number | null>(null);
  // The in-app practice-type picker was removed (BraveVoice focuses on stuttering, all ages),
  // so everyone starts on the stuttering focus.
  const [focuses, setFocuses] = useState<string[]>(['stuttering']);
  const [authSession, setAuthSession] = useState<OnboardingAuthSession | null>(null);

  const toggleFocus = (focus: string) =>
    setFocuses((prev) => (prev.includes(focus) ? prev.filter((f) => f !== focus) : [...prev, focus]));

  const setUsername = (next: string) => {
    setUsernameState(next);
    setStoredUsername(next);
  };

  // The real therapist name comes from the cloud lookup done on the join screens and is passed in.
  const connectToTherapist = (code: string, resolvedTherapistName?: string) => {
    setClassCode(code);
    setStoredClassCode(code);
    if (resolvedTherapistName) {
      setTherapistName(resolvedTherapistName);
      setIdentityValue(THERAPIST_NAME_KEY, resolvedTherapistName);
    }
  };

  const resetOnboarding = () => {
    setRole(null);
    setUsername('');
    setMode(null);
    setClassCode('');
    setStoredClassCode('');
    setTherapistName(null);
    setIdentityValue(THERAPIST_NAME_KEY, '');
    setAge(null);
    setFocuses(['stuttering']);
    setAuthSession(null);
  };

  return (
    <OnboardingContext.Provider
      value={{
        role,
        username,
        mode,
        classCode,
        therapistName,
        setRole,
        setUsername,
        setMode,
        setClassCode,
        connectToTherapist,
        resetOnboarding,
        age,
        setAge,
        focuses,
        toggleFocus,
        authSession,
        setAuthSession,
      }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return ctx;
}
