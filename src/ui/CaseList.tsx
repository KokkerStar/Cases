import { useId } from 'react';
import type { Case, LocalDate } from '../domain/case.ts';
import { CaseDetails } from './CaseDetails.tsx';

type Props = {
  name: string;
  cases: readonly Case[];
  /** Ile spraw powinno się tu zmieścić. Nadmiar i tak jest widoczny. */
  limit?: number;
  today: LocalDate;
  onEdit: (item: Case) => void;
  onClose: (item: Case) => void;
};

/** Pozwala wrócić z fokusem do sprawy, także gdy zmieniła miejsce. */
export function editButtonId(caseId: string): string {
  return `edytuj-${caseId}`;
}

export function CaseList({ name, cases, limit, today, onEdit, onClose }: Props) {
  const headingId = useId();
  const count = limit === undefined ? String(cases.length) : `${cases.length} z ${limit}`;
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId}>{`${name} (${count})`}</h2>
      {cases.length > 0 && (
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
      )}
    </section>
  );
}
