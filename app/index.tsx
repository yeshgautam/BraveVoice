import { Redirect } from 'expo-router';

// Onboarding-only build: the app opens straight into the onboarding flow.
export default function Index() {
  return <Redirect href="/onboarding/welcome" />;
}
