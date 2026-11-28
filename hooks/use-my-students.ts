// Loads the signed-in therapist's or parent's students from the cloud (RLS-scoped). Parent screens
// use `.child` (their first/only linked student). Re-exposes `reload` for after a link/add.

import { useCallback, useEffect, useState } from 'react';

import { CloudStudent, listMyStudents } from '@/lib/accounts/cloud';

export function useMyStudents() {
  const [students, setStudents] = useState<CloudStudent[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setStudents(await listMyStudents());
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { students, child: students[0] ?? null, loading, reload };
}
