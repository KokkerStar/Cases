import { useId, useRef, useState, type SubmitEvent } from 'react';
import { NOW_LIMIT, type Stage } from '../domain/case.ts';
import type { AddResult } from './useCases.ts';

type Props = {
  disabled: boolean;
  onAdd: (title: string, stage: Stage) => AddResult;
};
type Problem = Extract<AddResult, { ok: false }>['reason'];

const PLACES: readonly { stage: Stage; name: string }[] = [
  { stage: 'now', name: 'Teraz' },
  { stage: 'todo', name: 'Do załatwienia' },
  { stage: 'longterm', name: 'Długoterminowe' },
];

/** null: ten problem opisuje już LoadProblem. */
const MESSAGES: Record<Problem, string | null> = {
  empty: 'Wpisz, co trzeba zrobić.',
  'now-full': `„Teraz” jest pełne (limit ${NOW_LIMIT}). Wybierz inne miejsce.`,
  'not-loaded': null,
  invalid: 'Nie udało się zapisać sprawy przez błąd aplikacji. Tekst został w polu.',
  'write-failed':
    'Nie udało się zapisać sprawy. Tekst został w polu. Możliwe, że w przeglądarce brakuje miejsca.',
};

export function AddCase({ disabled, onAdd }: Props) {
  const [title, setTitle] = useState('');
  const [stage, setStage] = useState<Stage>('todo');
  const [problem, setProblem] = useState<Problem | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const message = problem === null ? null : MESSAGES[problem];

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const result = onAdd(title, stage);
    setProblem(result.ok ? null : result.reason);
    if (!result.ok) return;
    setTitle('');
    setStage('todo');
    field.current?.focus();
  }

  return (
    <form className="add" onSubmit={submit}>
      <label htmlFor={fieldId}>Co trzeba zrobić?</label>
      <div className="add-row">
        <input
          id={fieldId}
          ref={field}
          type="text"
          autoComplete="off"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button type="submit" disabled={disabled}>
          Dodaj
        </button>
      </div>
      <fieldset>
        <legend>Miejsce</legend>
        {PLACES.map((item) => (
          <label key={item.stage}>
            <input
              type="radio"
              name="stage"
              checked={stage === item.stage}
              onChange={() => setStage(item.stage)}
            />
            {item.name}
          </label>
        ))}
      </fieldset>
      {message !== null && (
        <p role="alert" className="problem">
          {message}
        </p>
      )}
    </form>
  );
}
