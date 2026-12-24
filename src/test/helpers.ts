import { screen, within } from '@testing-library/react';
import type { Case, Stage } from '../domain/case.ts';
import { STAGE_NAMES } from '../ui/StageField.tsx';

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

/** Treści spraw ze znacznikiem tego miejsca, w kolejności z listy „Sprawy”. Bez listy pusta tablica. */
export function titlesIn(stage: Stage): string[] {
  const list = screen.queryByRole('region', { name: /^Sprawy \(/ });
  if (list === null) return [];
  return within(list)
    .getAllByRole('listitem')
    .filter((row) => within(row).queryByText(STAGE_NAMES[stage], { selector: '.stage' }) !== null)
    .map((row) => within(row).getByRole('button', { name: /^Edytuj: / }))
    .map((button) => (button.getAttribute('aria-label') ?? '').replace('Edytuj: ', ''));
}
