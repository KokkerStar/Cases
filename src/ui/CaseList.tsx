import { useId } from 'react';
import { NOW_LIMIT, type Case, type LocalDate } from '../domain/case.ts';
import { CaseDetails } from './CaseDetails.tsx';

type Props = {
  /** Wszystkie otwarte sprawy, w kolejności z selectOpen. */
  cases: readonly Case[];
  nowCount: number;
  today: LocalDate;
  onEdit: (item: Case) => void;
  onClose: (item: Case) => void;
};

/** Pozwala wrócić z fokusem do sprawy, także gdy zmieniła miejsce. */
export function editButtonId(caseId: string): string {
  return `edytuj-${caseId}`;
}

export function CaseList({ cases, nowCount, today, onEdit, onClose }: Props) {
  const headingId = useId();
  if (cases.length === 0) return null;
  return (
    <section aria-labelledby={headingId}>
      <div className="list-head">
        <h2 id={headingId}>{`Sprawy (${cases.length})`}</h2>
        {nowCount > 0 && <p>{`Teraz: ${nowCount} z ${NOW_LIMIT}`}</p>}
      </div>
      <ul>
        {cases.map((item) => (
          <li key={item.id}>
            <div className="case">
              <div>{item.title}</div>
              <CaseDetails item={item} today={today} />
            </div>
            <div className="actions">
              <button
                type="button"
                id={editButtonId(item.id)}
                aria-label={`Edytuj: ${item.title}`}
                onClick={() => onEdit(item)}
              >
                Edytuj
              </button>
              <button type="button" aria-label={`Zamknij: ${item.title}`} onClick={() => onClose(item)}>
                Zamknij
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
