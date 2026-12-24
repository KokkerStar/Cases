import { Fragment, type ReactNode } from 'react';
import { isOverdue, type Case, type LocalDate } from '../domain/case.ts';
import { STAGE_NAMES } from './StageField.tsx';

/** Bez Date, żeby strefa czasowa nie przesunęła dnia. */
export function formatDate(date: LocalDate): string {
  return date.split('-').reverse().join('.');
}

type Props = {
  item: Case;
  today: LocalDate;
};

export function CaseDetails({ item, today }: Props) {
  const note = item.note.trim();
  const parts: ReactNode[] = [];
  if (item.urgent) parts.push('Pilne');
  if (item.dueOn !== null) {
    const date = formatDate(item.dueOn);
    parts.push(isOverdue(item, today) ? <strong className="overdue">{`Po terminie: ${date}`}</strong> : `Termin: ${date}`);
  }
  if (note !== '') parts.push(<span className="note">{note}</span>);
  return (
    <div className="details">
      <span className="stage">{STAGE_NAMES[item.stage]}</span>{' '}
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && ' · '}
          {part}
        </Fragment>
      ))}
    </div>
  );
}
