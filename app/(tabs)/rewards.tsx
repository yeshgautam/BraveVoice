// The Pins tab — just the rainbow grid of achievement pins. Tap a pin to see how to earn it and
// your progress. (Stars balance + Fin's Closet live on their own screens.)

import { Screen } from '@/components/app/ui';
import { PinsGrid } from '@/components/app/pins-grid';

export default function RewardsScreen() {
  return (
    <Screen title="Pins" subtitle="Collect a pin for every milestone. Tap one to see how to earn it!">
      <PinsGrid />
    </Screen>
  );
}
