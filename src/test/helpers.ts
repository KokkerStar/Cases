import { screen, within } from '@testing-library/react';
import type { Case } from '../domain/case.ts';

export function make(title: string, changes: Partial<Case> = {}): Case {
  return {
    id: title,
    title,
    note: '',
    stage: 'todo',
    urgent: false,
    dueOn: null,
    reviewOn: '2027-01-10',
    createdAt: '2026-12-01T10:00:00.000Z',
    closedAt: null,
    ...changes,
  };
}

/** Treści spraw pod nagłówkiem o dokładnie takiej treści, np. „Teraz (2 z 5)”. */
export function titlesUnder(heading: string): string[] {
  const section = screen.getByRole('region', { name: heading });
  return within(section)
    .queryAllByRole('button', { name: /^Edytuj: / })
    .map((button) => (button.getAttribute('aria-label') ?? '').replace('Edytuj: ', ''));
}
