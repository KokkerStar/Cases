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
  /** Tam, gdzie miejsca nie widać z nagłówka. */
  showStage?: boolean;
};

export function CaseDetails({ item, today, showStage = false }: Props) {
  const note = item.note.trim();
  const parts: ReactNode[] = [];
  if (showStage) parts.push(STAGE_NAMES[item.stage]);
  if (item.urgent) parts.push('Pilne');
  if (item.dueOn !== null) {
    const date = formatDate(item.dueOn);
    parts.push(isOverdue(item, today) ? <strong className="overdue">{`Po terminie: ${date}`}</strong> : `Termin: ${date}`);
  }
  if (note !== '') parts.push(note);
  if (parts.length === 0) return null;
  return (
    <div className="details">
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && ' · '}
          {part}
        </Fragment>
      ))}
    </div>
  );
}
