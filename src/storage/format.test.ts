import { describe, expect, test } from 'vitest';
import type { Case } from '../domain/case.ts';
import { parseBackup, parseCases, serializeBackup, serializeCases } from './format.ts';

const OPEN: Case = {
  id: 'a',
  title: 'Zażółcić gęślą jaźń',
  note: 'Dwie\nlinie',
  stage: 'todo',
  urgent: false,
  dueOn: null,
  reviewOn: '2026-12-31',
  createdAt: '2026-12-24T10:00:00.000Z',
  closedAt: null,
};
const CLOSED: Case = {
  ...OPEN,
  id: 'b',
  stage: 'longterm',
  urgent: true,
  dueOn: '2027-01-15',
  closedAt: '2026-12-25T08:30:00.000Z',
};

const CORRUPT = { ok: false, reason: 'corrupt' };
const file = (cases: unknown, extra: object = {}) => JSON.stringify({ schemaVersion: 1, cases, ...extra });

describe('zapis i odczyt', () => {
  test('zapisane sprawy wracają identyczne', () => {
    expect(parseCases(serializeCases([OPEN, CLOSED]))).toEqual({ ok: true, cases: [OPEN, CLOSED] });
  });
  test('pusta lista ma ustalony format i też wraca', () => {
    expect(JSON.parse(serializeCases([]))).toEqual({ schemaVersion: 1, cases: [] });
    expect(parseCases(serializeCases([]))).toEqual({ ok: true, cases: [] });
  });
  test('sześć spraw w „Teraz” wczytuje się w całości', () => {
    const six = ['1', '2', '3', '4', '5', '6'].map((id): Case => ({ ...OPEN, id, stage: 'now' }));
    expect(parseCases(file(six))).toEqual({ ok: true, cases: six });
  });
  test('nieznane pola nie przeszkadzają i nie trafiają do wyniku', () => {
    const text = file([{ ...OPEN, kolor: 'zielony' }], { exportedAt: '2026-12-24T10:00:00.000Z' });
    expect(parseCases(text)).toEqual({ ok: true, cases: [OPEN] });
  });
});

describe('odrzucanie danych', () => {
  test('nowsza wersja jest rozpoznana, nawet gdy sprawy mają nieznany kształt', () => {
    expect(parseCases('{"schemaVersion":2,"cases":{"a":1}}')).toEqual({ ok: false, reason: 'newer-version' });
  });

  test.each(['', '{', 'null', '[]', '{"schemaVersion":1}', '{"cases":[]}'])('uszkodzona całość: %j', (text) => {
    expect(parseCases(text)).toEqual(CORRUPT);
  });
  test.each([0, 1.5, '1'])('zła wersja: %j', (schemaVersion) => {
    expect(parseCases(file([], { schemaVersion }))).toEqual(CORRUPT);
  });

  test.each([
    ['id', ''],
    ['id', 7],
    ['title', '   '],
    ['title', null],
    ['note', null],
    ['stage', 'pilne'],
    ['stage', 'toString'],
    ['urgent', 'false'],
    ['dueOn', '2026-02-30'],
    ['reviewOn', null],
    ['reviewOn', '24.12.2026'],
    ['createdAt', null],
    ['createdAt', '2026-12-24'],
    ['createdAt', '2026-12-24T10:00:00Z'],
    ['closedAt', false],
    ['closedAt', 'wczoraj'],
  ])('złe pole %s: %j', (field, value) => {
    expect(parseCases(file([{ ...OPEN, [field]: value }]))).toEqual(CORRUPT);
  });
  test.each(Object.keys(OPEN))('brak pola %s', (field) => {
    expect(parseCases(file([{ ...OPEN, [field]: undefined }]))).toEqual(CORRUPT);
  });

  test('sprawa, która nie jest obiektem', () => {
    expect(parseCases(file([null]))).toEqual(CORRUPT);
  });
  test('jedna zła sprawa obok dobrej odrzuca całość', () => {
    expect(parseCases(file([OPEN, { ...CLOSED, title: '' }]))).toEqual(CORRUPT);
  });
  test('powtórzone id', () => {
    expect(parseCases(file([OPEN, { ...CLOSED, id: OPEN.id }]))).toEqual(CORRUPT);
  });
});

describe('kopia', () => {
  const SAVED_AT = '2026-12-24T10:00:00.000Z';

  test('sprawy i data zapisu wracają identyczne', () => {
    const text = serializeBackup([OPEN, CLOSED], SAVED_AT);
    expect(JSON.parse(text)).toEqual({ schemaVersion: 1, exportedAt: SAVED_AT, cases: [OPEN, CLOSED] });
    expect(parseBackup(text)).toEqual({ ok: true, cases: [OPEN, CLOSED], exportedAt: SAVED_AT });
  });
  test('surowe dane bez daty zapisu też są kopią', () => {
    expect(parseBackup(serializeCases([OPEN]))).toEqual({ ok: true, cases: [OPEN], exportedAt: null });
  });
  test.each(['', 5, null, '2026-12-24'])('zła data zapisu: %j', (exportedAt) => {
    expect(parseBackup(file([OPEN], { exportedAt }))).toEqual(CORRUPT);
  });
  test('nowsza wersja, jedna zła sprawa i zwykły tekst są odrzucone', () => {
    expect(parseBackup('{"schemaVersion":2,"exportedAt":7}')).toEqual({ ok: false, reason: 'newer-version' });
    expect(parseBackup(file([OPEN, { ...CLOSED, title: '' }], { exportedAt: SAVED_AT }))).toEqual(CORRUPT);
    expect(parseBackup('lista zakupów')).toEqual(CORRUPT);
  });
});
