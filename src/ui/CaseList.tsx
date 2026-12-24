import { useId } from 'react';
import type { Case } from '../domain/case.ts';

type Props = {
  name: string;
  cases: readonly Case[];
  /** Ile spraw powinno się tu zmieścić. Nadmiar i tak jest widoczny. */
  limit?: number;
  onEdit: (item: Case) => void;
  onClose: (item: Case) => void;
};

/** Pozwala wrócić z fokusem do sprawy, także gdy zmieniła miejsce. */
export function editButtonId(caseId: string): string {
  return `edytuj-${caseId}`;
}

/** Bez Date, żeby strefa czasowa nie przesunęła dnia. */
function details({ urgent, dueOn, note }: Case): string {
  const due = dueOn === null ? '' : `Termin: ${dueOn.split('-').reverse().join('.')}`;
  return [urgent ? 'Pilne' : '', due, note.trim()].filter((part) => part !== '').join(' · ');
}

export function CaseList({ name, cases, limit, onEdit, onClose }: Props) {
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
                {details(item) !== '' && <div className="details">{details(item)}</div>}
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
