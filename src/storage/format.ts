import { isLocalDate, type Case, type Stage } from '../domain/case.ts';

export const SCHEMA_VERSION = 1;

export type ParseResult =
  | { ok: true; cases: Case[] }
  | { ok: false; reason: 'corrupt' | 'newer-version' };

const CORRUPT: ParseResult = { ok: false, reason: 'corrupt' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilledText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isStage(value: unknown): value is Stage {
  return value === 'now' || value === 'todo' || value === 'longterm';
}

/** Tylko dokładny format z toISOString(), bo sortowanie porównuje te znaczniki jako teksty. */
export function isTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString() === value;
}

/** Zwraca sprawę tylko ze znanymi polami albo null, gdy któreś pole jest złe lub go brakuje. */
function parseCase(value: unknown): Case | null {
  if (!isRecord(value)) return null;
  const { id, title, note, stage, urgent, dueOn, reviewOn, createdAt, closedAt } = value;
  if (!isFilledText(id) || !isFilledText(title) || typeof note !== 'string') return null;
  if (!isStage(stage) || typeof urgent !== 'boolean') return null;
  if (dueOn !== null && !isLocalDate(dueOn)) return null;
  if (!isLocalDate(reviewOn) || !isTimestamp(createdAt)) return null;
  if (closedAt !== null && !isTimestamp(closedAt)) return null;
  return { id, title, note, stage, urgent, dueOn, reviewOn, createdAt, closedAt };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Sprawdza całość. Jedna zła sprawa odrzuca wszystko, żeby nie zniknęła po cichu przy następnym zapisie. */
export function parseCases(text: string): ParseResult {
  const data = parseJson(text);
  if (!isRecord(data)) return CORRUPT;

  const version = data.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version)) return CORRUPT;
  if (version > SCHEMA_VERSION) return { ok: false, reason: 'newer-version' };
  if (version !== SCHEMA_VERSION || !Array.isArray(data.cases)) return CORRUPT;

  const cases: Case[] = [];
  const ids = new Set<string>();
  for (const value of data.cases) {
    const item = parseCase(value);
    if (item === null || ids.has(item.id)) return CORRUPT;
    ids.add(item.id);
    cases.push(item);
  }
  return { ok: true, cases };
}

export function serializeCases(cases: readonly Case[]): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, cases });
}

export type BackupResult =
  /** exportedAt = null, gdy plik nie ma daty, np. naprawione ręcznie surowe dane. */
  | { ok: true; cases: Case[]; exportedAt: string | null }
  | { ok: false; reason: 'corrupt' | 'newer-version' };

/** Te same reguły co parseCases, a do tego data zapisu, jeśli jest, musi być poprawna. */
export function parseBackup(text: string): BackupResult {
  const result = parseCases(text);
  if (!result.ok) return result;
  const data = parseJson(text);
  const exportedAt = isRecord(data) ? data.exportedAt : undefined;
  if (exportedAt === undefined) return { ...result, exportedAt: null };
  return isTimestamp(exportedAt) ? { ...result, exportedAt } : { ok: false, reason: 'corrupt' };
}

export function serializeBackup(cases: readonly Case[], exportedAt: string): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, exportedAt, cases });
}
