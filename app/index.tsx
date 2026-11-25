import { Redirect } from 'expo-router';

import { getSession, sessionIsPersistent, signOut } from '@/lib/accounts/session';

// "Remember me": if someone is signed in on this device, open straight to their home; otherwise
// start onboarding. If they unchecked "Remember me" at login, this cold start drops the session so
// they begin fresh. (Grown-ups sign in with a username/password; a child is remembered after they
// join with a code / finish setup.)
export default function Index() {
  const session = getSession();
  if (session && !sessionIsPersistent()) {
    signOut();
    return <Redirect href="/onboarding/welcome" />;
  }
  if (session?.role === 'therapist') return <Redirect href="/therapist" />;
  if (session?.role === 'parent') return <Redirect href="/parent" />;
  if (session?.role === 'child') return <Redirect href="/home" />;
  return <Redirect href="/onboarding/welcome" />;
}
