// Real progress for one child, computed from their cloud sessions + homework (no mock data).
// Parent Home / Progress / Therapist screens read from here. Pass the child's studentCode.

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  CloudHomework,
  CloudSession,
  homeworkForStudentCloud,
  studentSessionsCloud,
} from '@/lib/accounts/cloud';

const dayKey = (iso: string) => (iso ? iso.slice(0, 10) : ''); // yyyy-mm-dd

export type ChildProgress = {
  loading: boolean;
  sessions: CloudSession[];
  homework: CloudHomework[];
  stats: {
    sessionsCount: number;
    totalStars: number;
    avgFluency: number; // 0–100, rounded
    homeworkDone: number;
    homeworkTotal: number;
    lastActive: string | null; // ISO
  };
  strategies: { name: string; score: number; sessions: number }[];
  focus: { weakestStrategy: string | null; topDisfluency: string | null };
  practicedDays: Set<string>; // yyyy-mm-dd the child practiced
  reload: () => void;
};

export function useChildProgress(studentCode?: string | null): ChildProgress {
  const [sessions, setSessions] = useState<CloudSession[]>([]);
  const [homework, setHomework] = useState<CloudHomework[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!studentCode) {
      setSessions([]);
      setHomework([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const [s, h] = await Promise.all([
      studentSessionsCloud(studentCode),
      homeworkForStudentCloud(studentCode),
    ]);
    setSessions(s);
    setHomework(h);
    setLoading(false);
  }, [studentCode]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return useMemo(() => {
    const withFluency = sessions.filter((s) => s.fluencyScore > 0);
    const avgFluency = withFluency.length
      ? Math.round(withFluency.reduce((n, s) => n + s.fluencyScore, 0) / withFluency.length)
      : 0;

    // Group by strategy → average fluency + session count.
    const byStrategy = new Map<string, { total: number; n: number; withScore: number; scoreSum: number }>();
    for (const s of sessions) {
      const name = s.strategyName || 'Any';
      const g = byStrategy.get(name) ?? { total: 0, n: 0, withScore: 0, scoreSum: 0 };
      g.n += 1;
      if (s.fluencyScore > 0) {
        g.withScore += 1;
        g.scoreSum += s.fluencyScore;
      }
      byStrategy.set(name, g);
    }
    const strategies = [...byStrategy.entries()]
      .map(([name, g]) => ({ name, sessions: g.n, score: g.withScore ? Math.round(g.scoreSum / g.withScore) : 0 }))
      .sort((a, b) => b.sessions - a.sessions);

    // Disfluency totals across all sessions → the most common kind.
    const dis = { Blocks: 0, Repetitions: 0, Prolongations: 0 };
    for (const s of sessions) {
      dis.Blocks += s.stutter.blocks;
      dis.Repetitions += s.stutter.repetitions;
      dis.Prolongations += s.stutter.prolongations;
    }
    const topDisfluency =
      dis.Blocks + dis.Repetitions + dis.Prolongations > 0
        ? (Object.entries(dis).sort((a, b) => b[1] - a[1])[0][0] as string)
        : null;
    const scored = strategies.filter((s) => s.score > 0);
    const weakestStrategy = scored.length
      ? scored.reduce((min, s) => (s.score < min.score ? s : min)).name
      : null;

    return {
      loading,
      sessions,
      homework,
      stats: {
        sessionsCount: sessions.length,
        totalStars: sessions.reduce((n, s) => n + s.starsEarned, 0),
        avgFluency,
        homeworkDone: homework.filter((h) => h.completedAt).length,
        homeworkTotal: homework.length,
        lastActive: sessions[0]?.sessionDate ?? null,
      },
      strategies,
      focus: { weakestStrategy, topDisfluency },
      practicedDays: new Set(sessions.map((s) => dayKey(s.sessionDate)).filter(Boolean)),
      reload,
    };
  }, [sessions, homework, loading, reload]);
}
