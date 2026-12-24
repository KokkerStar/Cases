import { useEffect, useState } from 'react';
import { createCase, hasRoomInNow, type Stage } from '../domain/case.ts';
import { loadCases, saveCases, subscribeCases, type LoadResult } from '../storage/local.ts';

export type AddResult =
  | { ok: true }
  | { ok: false; reason: 'empty' | 'now-full' | 'not-loaded' | 'invalid' | 'write-failed' };

export function useCases(): { loaded: LoadResult; add: (title: string, stage: Stage) => AddResult } {
  const [loaded, setLoaded] = useState(loadCases);

  useEffect(() => subscribeCases(() => setLoaded(loadCases())), []);

  function add(title: string, stage: Stage): AddResult {
    if (title.trim() === '') return { ok: false, reason: 'empty' };

    // Świeży odczyt, żeby nie skasować sprawy dodanej przed chwilą w innej karcie.
    const current = loadCases();
    setLoaded(current);
    if (!current.ok) return { ok: false, reason: 'not-loaded' };
    if (stage === 'now' && !hasRoomInNow(current.cases)) return { ok: false, reason: 'now-full' };

    const cases = [...current.cases, createCase({ id: crypto.randomUUID(), title, stage, now: new Date() })];
    const saved = saveCases(cases);
    if (saved.ok) {
      setLoaded({ ok: true, cases });
      return saved;
    }
    if (saved.reason === 'protected') {
      setLoaded(loadCases());
      return { ok: false, reason: 'not-loaded' };
    }
    return { ok: false, reason: saved.reason };
  }

  return { loaded, add };
}
