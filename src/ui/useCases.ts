import { useEffect, useState } from 'react';
import {
  closeCase,
  createCase,
  editCase,
  makeRoomInNow,
  reopenCase,
  toLocalDate,
  type Case,
  type CaseDraft,
  type Stage,
} from '../domain/case.ts';
import { loadCases, saveCases, subscribeCases, type LoadResult } from '../storage/local.ts';

export type ChangeProblem = 'empty' | 'now-full' | 'gone' | 'not-loaded' | 'invalid' | 'write-failed';
export type ChangeResult = { ok: true } | { ok: false; reason: ChangeProblem };
export type ReopenResult = { ok: true; stage: Stage } | { ok: false; reason: ChangeProblem };

function replaceCase(cases: readonly Case[], changed: Case): Case[] {
  return cases.map((item) => (item.id === changed.id ? changed : item));
}

export function useCases(): {
  loaded: LoadResult;
  add: (title: string, stage: Stage, postponeId: string | null) => ChangeResult;
  edit: (before: Case, draft: CaseDraft, postponeId: string | null) => ChangeResult;
  close: (id: string) => ChangeResult;
  reopen: (id: string) => ReopenResult;
} {
  const [loaded, setLoaded] = useState(loadCases);

  useEffect(() => subscribeCases(() => setLoaded(loadCases())), []);

  /** apply dostaje świeży odczyt, żeby nie skasować zmian z innej karty. Ta sama lista = nie ma czego zapisywać. */
  function change(apply: (cases: readonly Case[]) => readonly Case[] | ChangeProblem): ChangeResult {
    const current = loadCases();
    setLoaded(current);
    if (!current.ok) return { ok: false, reason: 'not-loaded' };

    const cases = apply(current.cases);
    if (typeof cases === 'string') return { ok: false, reason: cases };
    if (cases === current.cases) return { ok: true };

    const saved = saveCases(cases);
    if (saved.ok) {
      setLoaded({ ok: true, cases: [...cases] });
      return saved;
    }
    if (saved.reason === 'protected') {
      setLoaded(loadCases());
      return { ok: false, reason: 'not-loaded' };
    }
    return { ok: false, reason: saved.reason };
  }

  function add(title: string, stage: Stage, postponeId: string | null): ChangeResult {
    if (title.trim() === '') return { ok: false, reason: 'empty' };
    return change((cases) => {
      const now = new Date();
      const base = stage === 'now' ? makeRoomInNow(cases, postponeId, toLocalDate(now)) : cases;
      if (base === null) return 'now-full';
      return [...base, createCase({ id: crypto.randomUUID(), title, stage, now })];
    });
  }

  function edit(before: Case, draft: CaseDraft, postponeId: string | null): ChangeResult {
    if (draft.title.trim() === '') return { ok: false, reason: 'empty' };
    return change((cases) => {
      const current = cases.find((item) => item.id === before.id);
      if (current === undefined || current.closedAt !== null) return 'gone';

      const today = toLocalDate(new Date());
      const edited = editCase(current, before, draft, today);
      if (edited === current) return cases;
      const entersNow = edited.stage === 'now' && current.stage !== 'now';
      const base = entersNow ? makeRoomInNow(cases, postponeId, today) : cases;
      return base === null ? 'now-full' : replaceCase(base, edited);
    });
  }

  function close(id: string): ChangeResult {
    return change((cases) => {
      const item = cases.find((candidate) => candidate.id === id);
      if (item === undefined || item.closedAt !== null) return 'gone';
      return replaceCase(cases, closeCase(item, new Date()));
    });
  }

  function reopen(id: string): ReopenResult {
    let stage: Stage = 'todo';
    const result = change((cases) => {
      const item = cases.find((candidate) => candidate.id === id);
      if (item === undefined || item.closedAt === null) return 'gone';
      const reopened = reopenCase(cases, item, toLocalDate(new Date()));
      stage = reopened.stage;
      return replaceCase(cases, reopened);
    });
    return result.ok ? { ok: true, stage } : result;
  }

  return { loaded, add, edit, close, reopen };
}
