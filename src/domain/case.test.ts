import { describe, expect, test } from 'vitest';
import { addDays, hasRoomInNow, isLocalDate, isReviewDue, nextReview, selectAttention, selectNow, type Case } from './case.ts';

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

describe('daty', () => {
  test('przechodzą przez koniec roku i luty', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  test('przegląd: 7 dni dla bieżących, 30 dla długoterminowych', () => {
    expect(nextReview('now', TODAY)).toBe('2026-12-31');
    expect(nextReview('todo', TODAY)).toBe('2026-12-31');
    expect(nextReview('longterm', TODAY)).toBe('2027-01-23');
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
