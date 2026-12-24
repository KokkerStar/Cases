import type { Case } from '../domain/case.ts';
import { parseCases, serializeCases } from './format.ts';

export const STORAGE_KEY = 'cases.v1';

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

/** Woła onChange, gdy inna karta zmieni sprawy lub wyczyści dane. Zwraca funkcję, która kończy nasłuch. */
export function subscribeCases(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    // key === null oznacza, że wyczyszczono cały localStorage.
    if (event.key === STORAGE_KEY || event.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
