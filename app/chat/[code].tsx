// Care-team chat route, shared by all three roles. The signed-in role (from the device session)
// decides the data path inside CareChat; `code` is the student whose thread this is.

import { useLocalSearchParams, useRouter } from 'expo-router';

import { CareChat } from '@/components/app/care-chat';
import { getSession } from '@/lib/accounts/session';

export default function ChatRoute() {
  const router = useRouter();
  const { code, title, subtitle } = useLocalSearchParams<{ code?: string; title?: string; subtitle?: string }>();
  const role = getSession()?.role ?? 'child';
  return (
    <CareChat
      code={code ?? ''}
      role={role}
      title={title ?? 'Messages'}
      subtitle={subtitle}
      onClose={() => router.back()}
    />
  );
}
