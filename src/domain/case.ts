/** Data kalendarzowa bez godziny, w strefie użytkownika: "RRRR-MM-DD". */
export type LocalDate = string;

/** todo = „Do załatwienia”, now = „Teraz”, longterm = „Długoterminowe”. */
export type Stage = 'todo' | 'now' | 'longterm';

export type Case = {
  id: string;
  title: string;
  note: string;
  stage: Stage;
  urgent: boolean;
  /** Opcjonalny ostateczny dzień. */
  dueOn: LocalDate | null;
  /** Kiedy aplikacja ma ponownie zapytać o tę sprawę. */
  reviewOn: LocalDate;
  /** Znacznik ISO 8601 w UTC. */
  createdAt: string;
  /** null = sprawa otwarta. */
  closedAt: string | null;
};

export const NOW_LIMIT = 5;
export const DUE_SOON_DAYS = 3;
export const REVIEW_AFTER_DAYS: Record<Stage, number> = { now: 7, todo: 7, longterm: 30 };

/** Czy to istniejąca data w formacie "RRRR-MM-DD". Odrzuca też np. 30 lutego. */
export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Dzień w strefie użytkownika, nie w UTC. */
export function toLocalDate(moment: Date): LocalDate {
  const year = String(moment.getFullYear()).padStart(4, '0');
  const month = String(moment.getMonth() + 1).padStart(2, '0');
  const day = String(moment.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** Zwykły odstęp dla miejsca, ale nie później niż DUE_SOON_DAYS przed terminem i nie wcześniej niż jutro. */
export function nextReview({ stage, dueOn }: Pick<Case, 'stage' | 'dueOn'>, today: LocalDate): LocalDate {
  const regular = addDays(today, REVIEW_AFTER_DAYS[stage]);
  if (dueOn === null) return regular;
  const tomorrow = addDays(today, 1);
  const beforeDue = addDays(dueOn, -DUE_SOON_DAYS);
  if (beforeDue <= tomorrow) return tomorrow;
  return beforeDue < regular ? beforeDue : regular;
}

function withNextReview(item: Case, today: LocalDate): Case {
  return { ...item, reviewOn: nextReview(item, today) };
}

export function createCase(input: { id: string; title: string; stage: Stage; now: Date }): Case {
  const { id, title, stage, now } = input;
  return {
    id,
    title: title.trim(),
    note: '',
    stage,
    urgent: false,
    dueOn: null,
    reviewOn: nextReview({ stage, dueOn: null }, toLocalDate(now)),
    createdAt: now.toISOString(),
    closedAt: null,
  };
}

export function isReviewDue(item: Case, today: LocalDate): boolean {
  return item.closedAt === null && item.reviewOn <= today;
}

export function isDueSoon(item: Case, today: LocalDate): boolean {
  return item.closedAt === null && item.dueOn !== null && item.dueOn <= addDays(today, DUE_SOON_DAYS);
}

/** Termin dziś to jeszcze nie „po terminie”. */
export function isOverdue(item: Case, today: LocalDate): boolean {
  return item.closedAt === null && item.dueOn !== null && item.dueOn < today;
}

/** Pilne najpierw, potem najbliższy termin (bez terminu na końcu), potem najstarsze. */
function byImportance(a: Case, b: Case): number {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  const dueA = a.dueOn ?? '9999-12-31';
  const dueB = b.dueOn ?? '9999-12-31';
  if (dueA !== dueB) return dueA < dueB ? -1 : 1;
  if (a.createdAt === b.createdAt) return 0;
  return a.createdAt < b.createdAt ? -1 : 1;
}

/** Otwarte sprawy z jednego miejsca. Nigdy nie ucina: import może wczytać do „Teraz” więcej niż NOW_LIMIT spraw. */
export function selectStage(cases: readonly Case[], stage: Stage): Case[] {
  return cases.filter((c) => c.closedAt === null && c.stage === stage).sort(byImportance);
}

/** Wszystkie otwarte sprawy na jedną listę: najpierw „Teraz”, potem „Do załatwienia” i „Długoterminowe”. */
export function selectOpen(cases: readonly Case[]): Case[] {
  return [...selectStage(cases, 'now'), ...selectStage(cases, 'todo'), ...selectStage(cases, 'longterm')];
}

export function selectNow(cases: readonly Case[]): Case[] {
  return selectStage(cases, 'now');
}

/**
 * Pasek „Do sprawdzenia”: sprawy spoza „Teraz”, o których trzeba przypomnieć.
 * Przy bliskim terminie nextReview daje najdalej jutro. Późniejsza data nie uwzględnia terminu
 * (zapisy sprzed tej reguły), więc taka sprawa też jest do sprawdzenia.
 */
export function selectAttention(cases: readonly Case[], today: LocalDate): Case[] {
  const tomorrow = addDays(today, 1);
  return cases
    .filter((c) => c.stage !== 'now' && (isReviewDue(c, today) || (isDueSoon(c, today) && c.reviewOn > tomorrow)))
    .sort(byImportance);
}

export function hasRoomInNow(cases: readonly Case[]): boolean {
  return selectNow(cases).length < NOW_LIMIT;
}

/** Pola, które zmienia się w edycji. */
export type CaseDraft = Pick<Case, 'title' | 'note' | 'stage' | 'urgent' | 'dueOn'>;

/**
 * Nakłada na current tylko pola, które użytkownik zmienił względem before (sprawy z chwili otwarcia edycji).
 * Dzięki temu nie cofa zmian z innej karty. Bez różnic zwraca ten sam obiekt current.
 */
export function editCase(current: Case, before: Case, draft: CaseDraft, today: LocalDate): Case {
  const title = draft.title.trim();
  const changes: Partial<CaseDraft> = {
    ...(title !== before.title.trim() && { title }),
    ...(draft.note !== before.note && { note: draft.note }),
    ...(draft.stage !== before.stage && { stage: draft.stage }),
    ...(draft.urgent !== before.urgent && { urgent: draft.urgent }),
    ...(draft.dueOn !== before.dueOn && { dueOn: draft.dueOn }),
  };
  if (Object.keys(changes).length === 0) return current;
  return withNextReview({ ...current, ...changes }, today);
}

/** „Zostaw” w pasku: sprawa sprawdzona, bez innych zmian. */
export function keepCase(item: Case, today: LocalDate): Case {
  return withNextReview(item, today);
}

export function closeCase(item: Case, now: Date): Case {
  return { ...item, closedAt: now.toISOString() };
}

/** Otwiera sprawę na jej miejscu, a przy pełnym „Teraz” w „Do załatwienia”. */
export function reopenCase(cases: readonly Case[], item: Case, today: LocalDate): Case {
  const stage = item.stage === 'now' && !hasRoomInNow(cases) ? 'todo' : item.stage;
  return withNextReview({ ...item, stage, closedAt: null }, today);
}

/** Zamknięte sprawy, od ostatnio zamkniętej. */
export function selectClosed(cases: readonly Case[]): Case[] {
  return cases
    .filter((c) => c.closedAt !== null)
    .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? ''));
}

/** Lista gotowa na jeszcze jedną sprawę w „Teraz” albo null, gdy trzeba zapytać, którą odłożyć. */
export function makeRoomInNow(
  cases: readonly Case[],
  postponeId: string | null,
  today: LocalDate,
): Case[] | null {
  if (selectNow(cases).some((c) => c.id === postponeId)) {
    return cases.map((c) => (c.id === postponeId ? withNextReview({ ...c, stage: 'todo' }, today) : c));
  }
  return hasRoomInNow(cases) ? [...cases] : null;
}
