import type { Ref } from 'react';
import type { Case, LocalDate, Stage } from '../domain/case.ts';
import { formatDate } from './CaseDetails.tsx';
import { STAGE_NAMES } from './StageField.tsx';

export type NoticeContent =
  | { kind: 'closed'; item: Case }
  | { kind: 'reopened'; item: Case; stage: Stage }
  | { kind: 'kept'; item: Case; reviewOn: LocalDate }
  | { kind: 'moved'; item: Case; stage: Stage }
  | { kind: 'problem'; reason: 'gone' | 'failed' };

type Props = {
  content: NoticeContent | null;
  onUndo: (item: Case) => void;
  ref: Ref<HTMLDivElement>;
};

function message(content: NoticeContent): string {
  switch (content.kind) {
    case 'closed':
      return `Zamknięto „${content.item.title}”.`;
    case 'reopened':
      return content.stage === content.item.stage
        ? `Przywrócono „${content.item.title}” do „${STAGE_NAMES[content.stage]}”.`
        : `„Teraz” jest pełne, więc „${content.item.title}” jest teraz w „Do załatwienia”.`;
    case 'kept':
      return `Zostawiono „${content.item.title}”. Następne sprawdzenie: ${formatDate(content.reviewOn)}.`;
    case 'moved':
      return `Przeniesiono „${content.item.title}” do „${STAGE_NAMES[content.stage]}”.`;
    case 'problem':
      return content.reason === 'gone'
        ? 'Ta sprawa zmieniła się w innej karcie. Lista jest już aktualna.'
        : 'Nie udało się zapisać zmiany. Sprawa zostaje tam, gdzie była.';
  }
}

/** Element z role="status" jest na ekranie zawsze, bo czytniki ogłaszają dopiero zmianę jego treści. */
export function Notice({ content, onUndo, ref }: Props) {
  const isProblem = content?.kind === 'problem';
  return (
    <div ref={ref} tabIndex={-1} className={content === null ? undefined : isProblem ? 'notice problem' : 'notice'}>
      {isProblem && <p role="alert">{message(content)}</p>}
      <p role="status">{content !== null && !isProblem && message(content)}</p>
      {content?.kind === 'closed' && (
        <button type="button" onClick={() => onUndo(content.item)}>
          Cofnij
        </button>
      )}
    </div>
  );
}
