import { useId, useRef, useState } from 'react';
import type { Case, LocalDate, Stage } from '../domain/case.ts';
import { CaseDetails } from './CaseDetails.tsx';
import { chosenToPostpone, PostponeQuestion } from './PostponeQuestion.tsx';
import { STAGE_NAMES } from './StageField.tsx';
import type { ChangeResult } from './useCases.ts';

export const REVIEW_BAR_LIMIT = 5;

const MOVE_TARGETS: Record<Stage, readonly Stage[]> = {
  now: ['todo', 'longterm'],
  todo: ['now', 'longterm'],
  longterm: ['now', 'todo'],
};

type Props = {
  /** Wszystkie sprawy z selectAttention. */
  cases: readonly Case[];
  /** Sprawy z „Teraz”, z których można odłożyć jedną. */
  nowCases: readonly Case[];
  today: LocalDate;
  onKeep: (item: Case) => void;
  onMove: (item: Case, stage: Stage, postponeId: string | null) => ChangeResult;
  onClose: (item: Case) => void;
};

export function ReviewBar({ cases, nowCases, today, onKeep, onMove, onClose }: Props) {
  /** Sprawa, przy której widać pytanie, co odłożyć z „Teraz”. */
  const [askingId, setAskingId] = useState<string | null>(null);
  const askingButton = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const visible = cases.slice(0, REVIEW_BAR_LIMIT);
  const hidden = cases.length - visible.length;

  // Sprawa, która wróci do paska innego dnia, nie może wrócić z otwartym pytaniem.
  if (askingId !== null && !visible.some((item) => item.id === askingId)) setAskingId(null);
  if (cases.length === 0) return null;

  function move(item: Case, stage: Stage, postponeId: string | null) {
    const result = onMove(item, stage, postponeId);
    const isFull = !result.ok && result.reason === 'now-full';
    setAskingId(isFull ? item.id : null);
    // Kliknięta sprawa mogła zniknąć z pytania, a z nią fokus.
    if (isFull && postponeId !== null) askingButton.current?.focus();
  }

  function cancelMove() {
    askingButton.current?.focus();
    setAskingId(null);
  }

  return (
    <section aria-labelledby={headingId} className="review">
      <h2 id={headingId}>{`Do sprawdzenia (${cases.length})`}</h2>
      <ul>
        {visible.map((item) => (
          <li key={item.id}>
            <div className="case">
              <div>{item.title}</div>
              <CaseDetails item={item} today={today} showStage />
            </div>
            <div className="actions">
              <button
                type="button"
                aria-label={`Zostaw: ${item.title}`}
                onClick={() => {
                  setAskingId(null);
                  onKeep(item);
                }}
              >
                Zostaw
              </button>
              <button
                type="button"
                aria-label={`Zamknij: ${item.title}`}
                onClick={() => {
                  setAskingId(null);
                  onClose(item);
                }}
              >
                Zamknij
              </button>
              <span className="move">
                Przenieś do:
                {MOVE_TARGETS[item.stage].map((stage) => (
                  <button
                    key={stage}
                    ref={stage === 'now' && item.id === askingId ? askingButton : undefined}
                    type="button"
                    aria-label={`Przenieś do „${STAGE_NAMES[stage]}”: ${item.title}`}
                    onClick={() => move(item, stage, null)}
                  >
                    {STAGE_NAMES[stage]}
                  </button>
                ))}
              </span>
            </div>
            {item.id === askingId && (
              <form
                className="question"
                onSubmit={(event) => {
                  event.preventDefault();
                  move(item, 'now', chosenToPostpone(event));
                }}
              >
                <PostponeQuestion cases={nowCases} />
                <button type="button" onClick={cancelMove}>
                  Nie przenoś
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      {hidden > 0 && <p>{`i jeszcze ${hidden}`}</p>}
    </section>
  );
}
