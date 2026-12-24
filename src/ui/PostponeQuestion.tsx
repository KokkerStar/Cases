import { useId, type SubmitEvent } from 'react';
import { NOW_LIMIT, type Case } from '../domain/case.ts';

const FIELD = 'postpone';

/** Którą sprawę wybrano w pytaniu. null, gdy formularz wysłał zwykły przycisk albo Enter. */
export function chosenToPostpone(event: SubmitEvent): string | null {
  const button = event.nativeEvent.submitter;
  return button instanceof HTMLButtonElement && button.name === FIELD ? button.value : null;
}

/** Musi stać w formularzu za głównym przyciskiem: Enter w polu używa pierwszego przycisku typu submit. */
export function PostponeQuestion({ cases }: { cases: readonly Case[] }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="problem">
      <p id={id} role="alert">
        {`„Teraz” jest pełne (limit ${NOW_LIMIT}). Którą sprawę odłożyć do „Do załatwienia”?`}
      </p>
      <div className="actions">
        {cases.map((item) => (
          <button key={item.id} type="submit" name={FIELD} value={item.id}>
            {item.title}
          </button>
        ))}
      </div>
    </div>
  );
}
