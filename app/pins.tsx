// Full BraveVoice Pins collection — reached via "View All" on the Progress screen's Recent
// Achievements. The same rainbow grid as the Pins tab, with a back button.

import { Screen } from '@/components/app/ui';
import { PinsGrid } from '@/components/app/pins-grid';

export default function PinsScreen() {
  return (
    <Screen title="Pins" subtitle="Collect a pin for every milestone. Tap one to see how to earn it!" back>
      <PinsGrid />
    </Screen>
  );
}
