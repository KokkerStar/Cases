import { useId } from 'react';
import type { Case } from '../domain/case.ts';

type Props = {
  name: string;
  cases: readonly Case[];
  /** Ile spraw powinno się tu zmieścić. Nadmiar i tak jest widoczny. */
  limit?: number;
};

export function CaseList({ name, cases, limit }: Props) {
  const headingId = useId();
  const count = limit === undefined ? String(cases.length) : `${cases.length} z ${limit}`;
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId}>{`${name} (${count})`}</h2>
      {cases.length > 0 && (
        <ul>
          {cases.map((item) => (
            <li key={item.id}>{item.title}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
