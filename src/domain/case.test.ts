import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  addDays,
  closeCase,
  createCase,
  editCase,
  hasRoomInNow,
  isLocalDate,
  isOverdue,
  isReviewDue,
  keepCase,
  makeRoomInNow,
  nextReview,
  reopenCase,
  selectAttention,
  selectClosed,
  selectNow,
  selectOpen,
  selectStage,
  toLocalDate,
  type Case,
} from './case.ts';

const TODAY = '2026-12-24';

function make(id: string, changes: Partial<Case> = {}): Case {
  return {
    id,
    title: id,
    note: '',
    stage: 'now',
    urgent: false,
    dueOn: null,
    reviewOn: '2027-01-10',
    createdAt: '2026-12-01T10:00:00.000Z',
    closedAt: null,
    ...changes,
  };
}
const ids = (cases: Case[]) => cases.map((c) => c.id);

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('daty', () => {
  test('przechodzą przez koniec roku i luty', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  test('przegląd: 7 dni dla bieżących, 30 dla długoterminowych', () => {
    expect(nextReview({ stage: 'now', dueOn: null }, TODAY)).toBe('2026-12-31');
    expect(nextReview({ stage: 'todo', dueOn: null }, TODAY)).toBe('2026-12-31');
    expect(nextReview({ stage: 'longterm', dueOn: null }, TODAY)).toBe('2027-01-23');
  });
  test.each([
    ['todo', '2027-01-04', '2026-12-31'],
    ['todo', '2027-01-02', '2026-12-30'],
    ['todo', '2026-12-28', '2026-12-25'],
    ['todo', '2026-12-20', '2026-12-25'],
    ['longterm', '2027-01-15', '2027-01-12'],
  ] as const)('przegląd: %s z terminem %s wypada %s', (stage, dueOn, reviewOn) => {
    expect(nextReview({ stage, dueOn }, TODAY)).toBe(reviewOn);
  });
});

describe('isLocalDate', () => {
  test.each(['2026-12-24', '2028-02-29'])('przyjmuje %j', (value) => {
    expect(isLocalDate(value)).toBe(true);
  });
  test.each(['2026-02-30', '2026-13-01', '2026-1-5', '2026-12-24T00:00:00Z', '', null, 20261224])(
    'odrzuca %j',
    (value) => {
      expect(isLocalDate(value)).toBe(false);
    },
  );
});

describe('toLocalDate', () => {
  test.each([
    ['Europe/Warsaw', '2026-12-24T23:30:00.000Z', '2026-12-25'],
    ['America/New_York', '2026-12-25T03:00:00.000Z', '2026-12-24'],
    ['Europe/Warsaw', '2027-01-05T12:00:00.000Z', '2027-01-05'],
  ])('%s, %s to dzień %s', (zone, moment, day) => {
    vi.stubEnv('TZ', zone);
    expect(toLocalDate(new Date(moment))).toBe(day);
  });
});

test('createCase: przycina tytuł i liczy przegląd od dnia lokalnego', () => {
  vi.stubEnv('TZ', 'Europe/Warsaw');
  const now = new Date('2026-12-24T23:30:00.000Z');
  expect(createCase({ id: 'x', title: '  Kupić bilety ', stage: 'longterm', now })).toEqual({
    id: 'x',
    title: 'Kupić bilety',
    note: '',
    stage: 'longterm',
    urgent: false,
    dueOn: null,
    reviewOn: '2027-01-24',
    createdAt: '2026-12-24T23:30:00.000Z',
    closedAt: null,
  });
});

test('selectStage: otwarte sprawy z jednego miejsca, pilne, termin, wiek', () => {
  const cases = [
    make('nowa', { stage: 'todo', createdAt: '2026-12-20T10:00:00.000Z' }),
    make('stara', { stage: 'todo' }),
    make('termin', { stage: 'todo', dueOn: '2027-02-01' }),
    make('pilna', { stage: 'todo', urgent: true }),
    make('zamknięta', { stage: 'todo', closedAt: '2026-12-20T10:00:00.000Z' }),
    make('teraz'),
    make('kiedyś', { stage: 'longterm' }),
  ];
  expect(ids(selectStage(cases, 'todo'))).toEqual(['pilna', 'termin', 'stara', 'nowa']);
  expect(ids(selectStage(cases, 'longterm'))).toEqual(['kiedyś']);
});

describe('selectOpen', () => {
  test('„Teraz”, „Do załatwienia”, „Długoterminowe”, a w miejscu pilne i termin; bez zamkniętych', () => {
    const cases = [
      make('kiedyś', { stage: 'longterm' }),
      make('kiedyś pilna', { stage: 'longterm', urgent: true, dueOn: '2026-12-25' }),
      make('do załatwienia', { stage: 'todo' }),
      make('do załatwienia z terminem', { stage: 'todo', dueOn: '2027-02-01' }),
      make('zamknięta', { closedAt: '2026-12-20T10:00:00.000Z' }),
      make('teraz'),
      make('teraz pilna', { urgent: true }),
    ];
    expect(ids(selectOpen(cases))).toEqual([
      'teraz pilna',
      'teraz',
      'do załatwienia z terminem',
      'do załatwienia',
      'kiedyś pilna',
      'kiedyś',
    ]);
    expect(cases[0]?.id).toBe('kiedyś');
  });
  test('nadmiar w „Teraz” zostaje w całości', () => {
    const six = ['1', '2', '3', '4', '5', '6'];
    expect(ids(selectOpen(six.map((id) => make(id))))).toEqual(six);
  });
});

describe('Teraz', () => {
  test('pokazuje tylko otwarte sprawy z „Teraz”', () => {
    const cases = [make('a'), make('b', { closedAt: '2026-12-20T10:00:00.000Z' }), make('c', { stage: 'todo' })];
    expect(ids(selectNow(cases))).toEqual(['a']);
  });
  test('sortuje: pilne, termin, wiek; nie zmienia wejścia', () => {
    const cases = [
      make('nowa', { createdAt: '2026-12-20T10:00:00.000Z' }),
      make('stara'),
      make('termin', { dueOn: '2027-02-01' }),
      make('pilna', { urgent: true }),
    ];
    expect(ids(selectNow(cases))).toEqual(['pilna', 'termin', 'stara', 'nowa']);
    expect(cases[0]?.id).toBe('nowa');
  });
  test('limit 5: brak miejsca przy piątej sprawie, ale nadmiar po imporcie jest widoczny', () => {
    const six = ['1', '2', '3', '4', '5', '6'].map((id) => make(id));
    expect(hasRoomInNow(six.slice(0, 4))).toBe(true);
    expect(hasRoomInNow(six.slice(0, 5))).toBe(false);
    expect(selectNow(six)).toHaveLength(6);
  });
});

describe('Do sprawdzenia', () => {
  test('bierze sprawy z nadeszłym przeglądem lub terminem do 3 dni', () => {
    const cases = [
      make('przegląd dziś', { stage: 'longterm', reviewOn: TODAY }),
      make('przegląd jutro', { stage: 'longterm', reviewOn: '2026-12-25' }),
      make('termin za 3 dni', { stage: 'todo', dueOn: '2026-12-27' }),
      make('termin za 4 dni', { stage: 'todo', dueOn: '2026-12-28' }),
      make('po terminie', { stage: 'todo', dueOn: '2026-12-01' }),
    ];
    expect(ids(selectAttention(cases, TODAY))).toEqual(['po terminie', 'termin za 3 dni', 'przegląd dziś']);
  });
  test('pomija zamknięte i te, które już są w „Teraz”', () => {
    const cases = [
      make('zamknięta', { stage: 'todo', reviewOn: TODAY, closedAt: '2026-12-20T10:00:00.000Z' }),
      make('teraz', { reviewOn: TODAY }),
    ];
    expect(selectAttention(cases, TODAY)).toEqual([]);
    expect(isReviewDue(cases[1]!, TODAY)).toBe(true);
  });
});

describe('keepCase i termin', () => {
  test('„Zostaw” zmienia tylko datę przeglądu', () => {
    const item = make('a', { stage: 'todo', note: 'x', urgent: true, reviewOn: '2026-12-01' });
    expect(keepCase(item, TODAY)).toEqual({ ...item, reviewOn: '2026-12-31' });
  });
  test('sprawa z bliskim terminem po „Zostaw” znika do jutra', () => {
    const kept = keepCase(make('a', { stage: 'todo', dueOn: '2026-12-25' }), TODAY);
    expect(selectAttention([kept], TODAY)).toEqual([]);
    expect(selectAttention([kept], '2026-12-25')).toEqual([kept]);
  });
  test('sprawa z bliskim terminem, zapisana ze starą datą przeglądu, jest do sprawdzenia', () => {
    const old = make('a', { stage: 'todo', dueOn: '2026-12-26', reviewOn: '2026-12-31' });
    expect(selectAttention([old], TODAY)).toEqual([old]);
  });
  test('edycja, przywrócenie i odłożenie liczą przegląd z terminem', () => {
    const before = make('a', { stage: 'longterm' });
    expect(editCase(before, before, { ...before, dueOn: '2026-12-20' }, TODAY).reviewOn).toBe('2026-12-25');
    const closed = make('b', { stage: 'todo', dueOn: '2026-12-20', closedAt: '2026-12-21T10:00:00.000Z' });
    expect(reopenCase([closed], closed, TODAY).reviewOn).toBe('2026-12-25');
    const now = make('c', { dueOn: '2026-12-20' });
    expect(makeRoomInNow([now], 'c', TODAY)?.[0]).toMatchObject({ stage: 'todo', reviewOn: '2026-12-25' });
  });
  test('po terminie jest otwarta sprawa z terminem przed dziś', () => {
    const overdue = (changes: Partial<Case>) => isOverdue(make('a', changes), TODAY);
    expect(overdue({ dueOn: '2026-12-23' })).toBe(true);
    expect(overdue({ dueOn: TODAY })).toBe(false);
    expect(overdue({ dueOn: null })).toBe(false);
    expect(overdue({ dueOn: '2026-12-23', closedAt: '2026-12-23T10:00:00.000Z' })).toBe(false);
  });
});

describe('editCase', () => {
  const before = make('a', { stage: 'longterm', reviewOn: '2026-12-30' });

  test('bez zmian zwraca tę samą sprawę, więc przegląd się nie przesuwa', () => {
    expect(editCase(before, before, { ...before }, TODAY)).toBe(before);
  });
  test('zmiana notatki liczy się jak przegląd', () => {
    expect(editCase(before, before, { ...before, note: 'nowa' }, TODAY)).toEqual({
      ...before,
      note: 'nowa',
      reviewOn: '2027-01-23',
    });
  });
  test('przeniesienie liczy przegląd według nowego miejsca', () => {
    expect(editCase(before, before, { ...before, stage: 'todo' }, TODAY)).toEqual({
      ...before,
      stage: 'todo',
      reviewOn: '2026-12-31',
    });
  });
  test('nie cofa pól zmienionych w międzyczasie gdzie indziej', () => {
    const current = { ...before, dueOn: '2027-03-01', urgent: true };
    expect(editCase(current, before, { ...before, note: 'nowa' }, TODAY)).toMatchObject({
      note: 'nowa',
      dueOn: '2027-03-01',
      urgent: true,
    });
  });
  test('przycina tytuł, a same dodane spacje to nie zmiana', () => {
    expect(editCase(before, before, { ...before, title: ' Nowy ' }, TODAY).title).toBe('Nowy');
    expect(editCase(before, before, { ...before, title: ' a ' }, TODAY)).toBe(before);
    const padded = { ...before, title: ' a ' };
    expect(editCase(padded, padded, { ...padded }, TODAY)).toBe(padded);
  });
  test('usuwa termin', () => {
    const due = make('b', { dueOn: '2027-01-15' });
    expect(editCase(due, due, { ...due, dueOn: null }, TODAY).dueOn).toBeNull();
  });
});

describe('zamykanie i przywracanie', () => {
  const CLOSED_AT = '2026-12-20T10:00:00.000Z';
  const nowCases = (count: number) => Array.from({ length: count }, (_, i) => make(`n${i}`));

  test('closeCase zmienia tylko datę zamknięcia', () => {
    const item = make('a');
    expect(closeCase(item, new Date('2026-12-24T23:30:00.000Z'))).toEqual({
      ...item,
      closedAt: '2026-12-24T23:30:00.000Z',
    });
  });
  test('reopenCase: sprawa wraca na swoje miejsce z nowym przeglądem', () => {
    const item = make('a', { stage: 'longterm', closedAt: CLOSED_AT });
    expect(reopenCase([item], item, TODAY)).toEqual({ ...item, closedAt: null, reviewOn: '2027-01-23' });
  });
  test('reopenCase: do „Teraz” wraca, dopóki jest miejsce, a potem do „Do załatwienia”', () => {
    const item = make('a', { closedAt: CLOSED_AT });
    expect(reopenCase([...nowCases(4), item], item, TODAY)).toMatchObject({ stage: 'now', closedAt: null });
    expect(reopenCase([...nowCases(5), item], item, TODAY)).toMatchObject({
      stage: 'todo',
      closedAt: null,
      reviewOn: '2026-12-31',
    });
  });
  test('selectClosed: tylko zamknięte, od ostatnio zamkniętej', () => {
    const cases = [
      make('dawna', { closedAt: '2026-12-01T10:00:00.000Z' }),
      make('otwarta'),
      make('świeża', { closedAt: CLOSED_AT }),
    ];
    expect(ids(selectClosed(cases))).toEqual(['świeża', 'dawna']);
  });
});

describe('makeRoomInNow', () => {
  const nowCases = (count: number) => Array.from({ length: count }, (_, i) => make(`n${i}`));

  test('jest miejsce: lista bez zmian', () => {
    expect(makeRoomInNow(nowCases(4), null, TODAY)).toEqual(nowCases(4));
  });
  test('pełne: bez wyboru trzeba zapytać, a wybrana sprawa idzie do „Do załatwienia”', () => {
    const five = nowCases(5);
    expect(makeRoomInNow(five, null, TODAY)).toBeNull();
    const result = makeRoomInNow(five, 'n2', TODAY);
    expect(result?.[2]).toEqual({ ...five[2], stage: 'todo', reviewOn: '2026-12-31' });
    expect(ids(selectNow(result ?? []))).toEqual(['n0', 'n1', 'n3', 'n4']);
  });
  test.each(['nieznana', 'zamknięta', 'gdzie indziej'])('pełne, a wybrana sprawa to „%s”: pyta znowu', (id) => {
    const cases = [
      ...nowCases(5),
      make('zamknięta', { closedAt: '2026-12-20T10:00:00.000Z' }),
      make('gdzie indziej', { stage: 'todo' }),
    ];
    expect(makeRoomInNow(cases, id, TODAY)).toBeNull();
  });
  test('przy nadmiarze wystarczy odłożyć jedną', () => {
    expect(selectNow(makeRoomInNow(nowCases(6), 'n0', TODAY) ?? [])).toHaveLength(5);
  });
});
