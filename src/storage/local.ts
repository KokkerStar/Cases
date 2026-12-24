import type { Case } from '../domain/case.ts';
import { isTimestamp, parseCases, serializeCases } from './format.ts';

export const STORAGE_KEY = 'cases.v1';
/** Osobny klucz, żeby data kopii nie zmieniała formatu spraw. */
export const BACKUP_KEY = 'cases.lastBackup';

export type LoadResult =
  | { ok: true; cases: Case[] }
  /** raw to nietknięta treść, którą użytkownik może pobrać. */
  | { ok: false; reason: 'corrupt' | 'newer-version'; raw: string }
  | { ok: false; reason: 'unavailable' };

export type SaveResult =
  | { ok: true }
  /** protected = w przeglądarce leżą dane, których nie rozumiemy, więc ich nie nadpisujemy. */
  | { ok: false; reason: 'protected' | 'invalid' | 'write-failed' };

export function loadCases(): LoadResult {
  let raw: string | null;
  try {
    // Przy zablokowanych danych witryny wyjątek rzuca już samo window.localStorage.
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
  if (raw === null) return { ok: true, cases: [] };
  const result = parseCases(raw);
  return result.ok ? result : { ...result, raw };
}

export function saveCases(cases: readonly Case[]): SaveResult {
  const text = serializeCases(cases);
  if (!parseCases(text).ok) return { ok: false, reason: 'invalid' };

  const current = loadCases();
  if (!current.ok) {
    return { ok: false, reason: current.reason === 'unavailable' ? 'write-failed' : 'protected' };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, text);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'write-failed' };
  }
}

/** Surowa treść spod STORAGE_KEY. null = brak klucza. */
export type RawText = { ok: true; text: string | null } | { ok: false };

export function readRaw(): RawText {
  try {
    return { ok: true, text: window.localStorage.getItem(STORAGE_KEY) };
  } catch {
    return { ok: false };
  }
}

export type SwapResult =
  | { ok: true; previous: string | null; written: string | null }
  /** changed = pod kluczem leży już co innego, niż widział użytkownik. */
  | { ok: false; reason: 'changed' | 'invalid' | 'write-failed' };

function swapRaw(next: string | null, expected: string | null): SwapResult {
  const current = readRaw();
  if (!current.ok) return { ok: false, reason: 'write-failed' };
  if (current.text !== expected) return { ok: false, reason: 'changed' };
  try {
    if (next === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, next);
    return { ok: true, previous: current.text, written: next };
  } catch {
    return { ok: false, reason: 'write-failed' };
  }
}

/**
 * Świadome zastąpienie wszystkich danych, także tych, których nie rozumiemy. Omija ochronę z saveCases,
 * więc wolno je wołać tylko po potwierdzeniu. expected to treść, którą widział użytkownik.
 */
export function replaceCases(cases: readonly Case[], expected: string | null): SwapResult {
  const text = serializeCases(cases);
  if (!parseCases(text).ok) return { ok: false, reason: 'invalid' };
  return swapRaw(text, expected);
}

/** Cofnięcie: przywraca previous, o ile pod kluczem nadal jest written. */
export function undoReplace(previous: string | null, written: string | null): SwapResult {
  return swapRaw(previous, written);
}

/** Znacznik toISOString() albo null, także gdy wartość jest zła lub dostęp zablokowany. */
export function loadLastBackup(): string | null {
  try {
    const value = window.localStorage.getItem(BACKUP_KEY);
    return isTimestamp(value) ? value : null;
  } catch {
    return null;
  }
}

/** null usuwa datę. */
export function saveLastBackup(exportedAt: string | null): void {
  try {
    if (exportedAt === null) window.localStorage.removeItem(BACKUP_KEY);
    else window.localStorage.setItem(BACKUP_KEY, exportedAt);
  } catch {
    // Brak daty daje najwyżej zbędne przypomnienie, więc nie przerywamy pracy.
  }
}

/** Woła onChange, gdy inna karta zmieni sprawy, datę kopii lub wyczyści dane. Zwraca funkcję, która kończy nasłuch. */
export function subscribeCases(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    // key === null oznacza, że wyczyszczono cały localStorage.
    if (event.key === STORAGE_KEY || event.key === BACKUP_KEY || event.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
