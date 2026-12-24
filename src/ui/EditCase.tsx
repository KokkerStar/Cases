import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import type { Case, CaseDraft, Stage } from '../domain/case.ts';
import { chosenToPostpone, PostponeQuestion } from './PostponeQuestion.tsx';
import { StageField } from './StageField.tsx';
import type { ChangeProblem, ChangeResult } from './useCases.ts';

type Props = {
  /** Sprawa z chwili otwarcia okna. Późniejsze zmiany z innej karty jej nie podmieniają. */
  item: Case;
  /** Sprawy z „Teraz”, z których można odłożyć jedną. */
  nowCases: readonly Case[];
  onSave: (draft: CaseDraft, postponeId: string | null) => ChangeResult;
  onClose: () => void;
};

const MESSAGES: Record<Exclude<ChangeProblem, 'now-full'>, string> = {
  empty: 'Wpisz treść sprawy.',
  gone: 'Tej sprawy nie ma już wśród otwartych. Zmiany są nadal w tym oknie, więc możesz je skopiować.',
  'not-loaded':
    'Nie udało się odczytać spraw, więc nic nie zapisano. Skopiuj zmiany i zamknij to okno, żeby zobaczyć przyczynę.',
  invalid: 'Nie udało się zapisać zmian przez błąd aplikacji. Są nadal w tym oknie.',
  'write-failed':
    'Nie udało się zapisać zmian. Są nadal w tym oknie. Możliwe, że w przeglądarce brakuje miejsca.',
};

export function EditCase({ item, nowCases, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<CaseDraft>(item);
  /** Nowy obiekt po każdej nieudanej próbie, żeby komunikat znów wrócił w kadr. */
  const [failure, setFailure] = useState<{ reason: ChangeProblem } | null>(null);
  const problem = failure?.reason ?? null;
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  // Na niskim ekranie pytanie i komunikat są pod widoczną częścią okna.
  useEffect(() => {
    if (failure && dialog.current) dialog.current.scrollTop = dialog.current.scrollHeight;
  }, [failure]);

  function update(changes: Partial<CaseDraft>) {
    setDraft({ ...draft, ...changes });
  }

  function changeStage(stage: Stage) {
    update({ stage });
    if (problem === 'now-full') setFailure(null);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const result = onSave(draft, chosenToPostpone(event));
    if (!result.ok) setFailure({ reason: result.reason });
  }

  return (
    <dialog ref={dialog} aria-labelledby={`${id}-heading`} onClose={onClose}>
      <h2 id={`${id}-heading`}>Edycja sprawy</h2>
      <form onSubmit={submit}>
        <label htmlFor={`${id}-title`}>Treść</label>
        <input
          id={`${id}-title`}
          type="text"
          autoComplete="off"
          value={draft.title}
          onChange={(event) => update({ title: event.target.value })}
        />
        <StageField value={draft.stage} onChange={changeStage} />
        <label className="check">
          <input
            type="checkbox"
            checked={draft.urgent}
            onChange={(event) => update({ urgent: event.target.checked })}
          />
          Pilne
        </label>
        <label htmlFor={`${id}-due`}>Termin</label>
        <input
          id={`${id}-due`}
          type="date"
          min="2000-01-01"
          max="9999-12-31"
          value={draft.dueOn ?? ''}
          onChange={(event) => update({ dueOn: event.target.value === '' ? null : event.target.value })}
        />
        <label htmlFor={`${id}-note`}>Notatka</label>
        <textarea
          id={`${id}-note`}
          rows={4}
          value={draft.note}
          onChange={(event) => update({ note: event.target.value })}
        />
        <div className="actions">
          <button type="submit">Zapisz</button>
          <button type="button" onClick={onClose}>
            Anuluj
          </button>
        </div>
        {problem === 'now-full' && <PostponeQuestion cases={nowCases} />}
        {problem !== null && problem !== 'now-full' && (
          <p role="alert" className="problem">
            {MESSAGES[problem]}
          </p>
        )}
      </form>
    </dialog>
  );
}
