import { expect, test } from 'vitest';
import { make } from '../test/helpers.ts';
import { backupReminder } from './backup.ts';

const TODAY = '2026-12-24';
const from = (day: string, closedAt: string | null = null) =>
  make(day, { createdAt: `${day}T12:00:00.000Z`, closedAt });

test('bez spraw nie ma czego kopiować', () => {
  expect(backupReminder([], null, TODAY)).toBe('none');
  expect(backupReminder([], '2026-01-01', TODAY)).toBe('none');
});

test('bez kopii przypomina od 7. dnia najstarszej sprawy, także zamkniętej', () => {
  expect(backupReminder([from('2026-12-24'), from('2026-12-18')], null, TODAY)).toBe('none');
  expect(backupReminder([from('2026-12-24'), from('2026-12-17')], null, TODAY)).toBe('never');
  const closed = from('2026-12-17', '2026-12-18T12:00:00.000Z');
  expect(backupReminder([closed, from('2026-12-24')], null, TODAY)).toBe('never');
});

test('kopia sprzed 30 dni wystarcza, sprzed 31 już nie', () => {
  const cases = [from('2026-01-01')];
  expect(backupReminder(cases, '2026-12-24', TODAY)).toBe('none');
  expect(backupReminder(cases, '2026-11-24', TODAY)).toBe('none');
  expect(backupReminder(cases, '2026-11-23', TODAY)).toBe('old');
});

test('data kopii z przyszłości działa jak brak kopii', () => {
  expect(backupReminder([from('2026-12-17')], '2026-12-25', TODAY)).toBe('never');
  expect(backupReminder([from('2026-12-18')], '2026-12-25', TODAY)).toBe('none');
});
