import { MultiPickScreen } from '@/components/onboarding/multi-pick';
import { FOCUS_OPTIONS } from '@/constants/onboarding-theme';
import { useOnboarding } from '@/contexts/onboarding-context';

// Step 4 — which speech types the child is practicing (multi-select, at least one).
export default function SpeechFocusScreen() {
  const { focuses, toggleFocus } = useOnboarding();
  return (
    <MultiPickScreen
      step="speech-focus"
      title="What will we practice?"
      subtitle="Pick one or more — you can change this anytime."
      options={FOCUS_OPTIONS}
      selected={focuses}
      onToggle={toggleFocus}
      next="/onboarding/mode-select"
      line="pick_practice"
    />
  );
}
