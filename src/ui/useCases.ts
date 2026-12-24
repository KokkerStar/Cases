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
import { backupReminder, type BackupReminder } from '../domain/backup.ts';
import { parseCases, serializeBackup } from '../storage/format.ts';
import {
  loadCases,
  loadLastBackup,
  readRaw,
  replaceCases,
  saveCases,
  saveLastBackup,
  subscribeCases,
  undoReplace,
  type LoadResult,
  type SwapResult,
} from '../storage/local.ts';
import { isPersisted, requestPersistence } from '../storage/persist.ts';
import { downloadText } from './download.ts';

export type ChangeProblem = 'empty' | 'now-full' | 'gone' | 'not-loaded' | 'invalid' | 'write-failed';
export type ChangeResult = { ok: true } | { ok: false; reason: ChangeProblem };
export type KeepResult = { ok: true; reviewOn: LocalDate } | { ok: false; reason: ChangeProblem };
export type ReopenResult = { ok: true; stage: Stage } | { ok: false; reason: ChangeProblem };

/** Obecne dane razem z surową treścią, z której powstały. */
export type Snapshot = { raw: string | null; loaded: Exclude<LoadResult, { reason: 'unavailable' }> };
/** Wszystko, czego trzeba, żeby cofnąć wczytanie kopii. */
export type UndoRestore = { previous: string | null; written: string | null; lastBackup: string | null };
export type SwapProblem = Extract<SwapResult, { ok: false }>['reason'];
export type RestoreResult = { ok: true; undo: UndoRestore } | { ok: false; reason: SwapProblem };

/** null = przeglądarka blokuje dostęp do danych. */
export function takeSnapshot(): Snapshot | null {
  const current = readRaw();
  if (!current.ok) return null;
  const raw = current.text;
  if (raw === null) return { raw, loaded: { ok: true, cases: [] } };
  const result = parseCases(raw);
  return { raw, loaded: result.ok ? result : { ...result, raw } };
}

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
  backup: {
    lastBackup: LocalDate | null;
    reminder: BackupReminder;
    /** Czy przeglądarka obiecała nie usuwać danych sama. */
    persisted: boolean;
    /** Zwraca nazwę pliku albo null, gdy spraw nie da się odczytać. */
    download: () => string | null;
    /** Wołać tylko po potwierdzeniu: zastępuje wszystkie dane. */
    restore: (cases: readonly Case[], expected: string | null) => RestoreResult;
    undo: (step: UndoRestore) => SwapResult;
  };
} {
  const [loaded, setLoaded] = useState(loadCases);
  const [today, setToday] = useState(currentDate);

  const [lastBackup, setLastBackup] = useState(loadLastBackup);
  const [persisted, setPersisted] = useState(false);

  function refresh() {
    setToday(currentDate());
    setLoaded(loadCases());
    setLastBackup(loadLastBackup());
  }

  useEffect(() => subscribeCases(refresh), []);

  useEffect(() => {
    void isPersisted().then((answer) => {
      if (answer) setPersisted(true);
    });
  }, []);

  // Aplikacja bywa otwarta przez kilka dni, więc po powrocie do okna sprawdza datę.
  useEffect(() => {
    const refreshDate = () => setToday(currentDate());
    window.addEventListener('focus', refreshDate);
    document.addEventListener('visibilitychange', refreshDate);
    return () => {
      window.removeEventListener('focus', refreshDate);
      document.removeEventListener('visibilitychange', refreshDate);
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

  function askForPersistence() {
    void requestPersistence().then((answer) => {
      if (answer) setPersisted(true);
    });
  }

  function download(): string | null {
    const current = loadCases();
    if (!current.ok) {
      refresh();
      return null;
    }
    const now = new Date();
    const name = `cases-kopia-${toLocalDate(now)}.json`;
    downloadText(name, serializeBackup(current.cases, now.toISOString()), 'application/json');
    saveLastBackup(now.toISOString());
    refresh();
    askForPersistence();
    return name;
  }

  function restore(cases: readonly Case[], expected: string | null): RestoreResult {
    const result = replaceCases(cases, expected);
    if (!result.ok) {
      refresh();
      return result;
    }
    const undo = { previous: result.previous, written: result.written, lastBackup: loadLastBackup() };
    // W tej chwili plik i aplikacja mają to samo, więc plik jest aktualną kopią.
    saveLastBackup(new Date().toISOString());
    refresh();
    askForPersistence();
    return { ok: true, undo };
  }

  function undo(step: UndoRestore): SwapResult {
    const result = undoReplace(step.previous, step.written);
    if (result.ok) saveLastBackup(step.lastBackup);
    refresh();
    return result;
  }

  const lastBackupDate = lastBackup === null ? null : toLocalDate(new Date(lastBackup));
  const backup = {
    lastBackup: lastBackupDate,
    reminder: loaded.ok ? backupReminder(loaded.cases, lastBackupDate, today) : ('none' as const),
    persisted,
    download,
    restore,
    undo,
  };
  return { loaded, today, add, edit, keep, close, reopen, backup };
}
