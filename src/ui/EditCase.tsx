import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { NOW_LIMIT, type Case, type CaseDraft } from '../domain/case.ts';
import { StageField } from './StageField.tsx';
import type { ChangeProblem, ChangeResult } from './useCases.ts';

type Props = {
  /** Sprawa z chwili otwarcia okna. Późniejsze zmiany z innej karty jej nie podmieniają. */
  item: Case;
  onSave: (draft: CaseDraft, postponeId: string | null) => ChangeResult;
  onClose: () => void;
};

const MESSAGES: Record<ChangeProblem, string> = {
  empty: 'Wpisz treść sprawy.',
  'now-full': `„Teraz” jest pełne (limit ${NOW_LIMIT}).`,
  gone: 'Tej sprawy nie ma już wśród otwartych. Zmiany są nadal w tym oknie, więc możesz je skopiować.',
  'not-loaded':
    'Nie udało się odczytać spraw, więc nic nie zapisano. Skopiuj zmiany i zamknij to okno, żeby zobaczyć przyczynę.',
  invalid: 'Nie udało się zapisać zmian przez błąd aplikacji. Są nadal w tym oknie.',
  'write-failed':
    'Nie udało się zapisać zmian. Są nadal w tym oknie. Możliwe, że w przeglądarce brakuje miejsca.',
};

export function EditCase({ item, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<CaseDraft>(item);
  const [problem, setProblem] = useState<ChangeProblem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  function update(changes: Partial<CaseDraft>) {
    setDraft({ ...draft, ...changes });
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const result = onSave(draft, null);
    if (!result.ok) setProblem(result.reason);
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
        <StageField value={draft.stage} onChange={(stage) => update({ stage })} />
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
        {problem !== null && (
          <p role="alert" className="problem">
            {MESSAGES[problem]}
          </p>
        )}
      </form>
    </dialog>
  );
}
