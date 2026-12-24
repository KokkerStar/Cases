import type { Case } from '../domain/case.ts';

type Props = {
  cases: readonly Case[];
  onReopen: (item: Case) => void;
};

export function ClosedCases({ cases, onReopen }: Props) {
  if (cases.length === 0) return null;
  return (
    <details>
      <summary>{`Zamknięte (${cases.length})`}</summary>
      <ul>
        {cases.map((item) => (
          <li key={item.id}>
            <div className="case">{item.title}</div>
            <div className="actions">
              <button type="button" aria-label={`Przywróć: ${item.title}`} onClick={() => onReopen(item)}>
                Przywróć
              </button>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
