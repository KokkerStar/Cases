import { useId, useRef, useState, type SubmitEvent } from 'react';
import type { Case, Stage } from '../domain/case.ts';
import { chosenToPostpone, PostponeQuestion } from './PostponeQuestion.tsx';
import { StageField } from './StageField.tsx';
import type { ChangeProblem, ChangeResult } from './useCases.ts';

type Props = {
  disabled: boolean;
  /** Sprawy z „Teraz”, z których można odłożyć jedną. */
  nowCases: readonly Case[];
  onAdd: (title: string, stage: Stage, postponeId: string | null) => ChangeResult;
};

/** null: ten problem opisuje już coś innego (LoadProblem, PostponeQuestion) albo nie zdarza się przy dodawaniu. */
const MESSAGES: Record<ChangeProblem, string | null> = {
  empty: 'Wpisz, co trzeba zrobić.',
  'now-full': null,
  gone: null,
  'not-loaded': null,
  invalid: 'Nie udało się zapisać sprawy przez błąd aplikacji. Tekst został w polu.',
  'write-failed':
    'Nie udało się zapisać sprawy. Tekst został w polu. Możliwe, że w przeglądarce brakuje miejsca.',
};

export function AddCase({ disabled, nowCases, onAdd }: Props) {
  const [title, setTitle] = useState('');
  const [stage, setStage] = useState<Stage>('todo');
  const [problem, setProblem] = useState<ChangeProblem | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const fieldId = useId();
  const message = problem === null ? null : MESSAGES[problem];

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const result = onAdd(title, stage, chosenToPostpone(event));
    setProblem(result.ok ? null : result.reason);
    if (!result.ok) return;
    setTitle('');
    setStage('todo');
    field.current?.focus();
  }

  function changeStage(next: Stage) {
    setStage(next);
    if (problem === 'now-full') setProblem(null);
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
      <StageField value={stage} onChange={changeStage} />
      {problem === 'now-full' && <PostponeQuestion cases={nowCases} />}
      {message !== null && (
        <p role="alert" className="problem">
          {message}
        </p>
      )}
    </form>
  );
}
