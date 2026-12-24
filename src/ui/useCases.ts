import { useEffect, useState } from 'react';
import {
  closeCase,
  createCase,
  editCase,
  keepCase,
  makeRoomInNow,
  reopenCase,
  toLocalDate,
  type Case,
  type CaseDraft,
  type LocalDate,
  type Stage,
} from '../domain/case.ts';
import { loadCases, saveCases, subscribeCases, type LoadResult } from '../storage/local.ts';

export type ChangeProblem = 'empty' | 'now-full' | 'gone' | 'not-loaded' | 'invalid' | 'write-failed';
export type ChangeResult = { ok: true } | { ok: false; reason: ChangeProblem };
export type KeepResult = { ok: true; reviewOn: LocalDate } | { ok: false; reason: ChangeProblem };
export type ReopenResult = { ok: true; stage: Stage } | { ok: false; reason: ChangeProblem };

function currentDate(): LocalDate {
  return toLocalDate(new Date());
}

function replaceCase(cases: readonly Case[], changed: Case): Case[] {
  return cases.map((item) => (item.id === changed.id ? changed : item));
}

export function useCases(): {
  loaded: LoadResult;
  /** Dzisiejsza data na ekranie. Zapis bierze datę z zegara w chwili zmiany. */
  today: LocalDate;
  add: (title: string, stage: Stage, postponeId: string | null) => ChangeResult;
  edit: (before: Case, draft: CaseDraft, postponeId: string | null) => ChangeResult;
  keep: (id: string) => KeepResult;
  close: (id: string) => ChangeResult;
  reopen: (id: string) => ReopenResult;
} {
  const [loaded, setLoaded] = useState(loadCases);
  const [today, setToday] = useState(currentDate);

  useEffect(() => subscribeCases(() => setLoaded(loadCases())), []);

  // Aplikacja bywa otwarta przez kilka dni, więc po powrocie do okna sprawdza datę.
  useEffect(() => {
    const refresh = () => setToday(currentDate());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  /** apply dostaje świeży odczyt, żeby nie skasować zmian z innej karty. Ta sama lista = nie ma czego zapisywać. */
  function change(apply: (cases: readonly Case[]) => readonly Case[] | ChangeProblem): ChangeResult {
    setToday(currentDate());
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

      const now = currentDate();
      const edited = editCase(current, before, draft, now);
      if (edited === current) return cases;
      const entersNow = edited.stage === 'now' && current.stage !== 'now';
      const base = entersNow ? makeRoomInNow(cases, postponeId, now) : cases;
      return base === null ? 'now-full' : replaceCase(base, edited);
    });
  }

  function keep(id: string): KeepResult {
    let reviewOn = '';
    const result = change((cases) => {
      const item = cases.find((candidate) => candidate.id === id);
      if (item === undefined || item.closedAt !== null) return 'gone';
      const kept = keepCase(item, currentDate());
      reviewOn = kept.reviewOn;
      return replaceCase(cases, kept);
    });
    return result.ok ? { ok: true, reviewOn } : result;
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
      const reopened = reopenCase(cases, item, currentDate());
      stage = reopened.stage;
      return replaceCase(cases, reopened);
    });
    return result.ok ? { ok: true, stage } : result;
  }

  return { loaded, today, add, edit, keep, close, reopen };
}
