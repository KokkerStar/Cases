import type { Ref } from 'react';
import type { Case, LocalDate, Stage } from '../domain/case.ts';
import { formatDate } from './CaseDetails.tsx';
import type { FileProblem } from './Backup.tsx';
import { STAGE_NAMES } from './StageField.tsx';
import type { UndoRestore } from './useCases.ts';

export type NoticeContent =
  | { kind: 'closed'; item: Case }
  | { kind: 'reopened'; item: Case; stage: Stage }
  | { kind: 'kept'; item: Case; reviewOn: LocalDate }
  | { kind: 'moved'; item: Case; stage: Stage }
  | { kind: 'downloaded'; name: string }
  | { kind: 'restored'; count: number; undo: UndoRestore }
  | { kind: 'restore-undone' }
  | { kind: 'problem'; reason: Problem };

type Problem = 'gone' | 'failed' | FileProblem | 'undo-changed' | 'undo-failed';

const PROBLEMS: Record<Problem, string> = {
  gone: 'Ta sprawa zmieniła się w innej karcie. Lista jest już aktualna.',
  failed: 'Nie udało się zapisać zmiany. Sprawa zostaje tam, gdzie była.',
  corrupt: 'Ten plik nie jest poprawną kopią Cases. Obecne dane zostają bez zmian.',
  'newer-version':
    'Tę kopię zapisała nowsza wersja Cases. Odśwież stronę i spróbuj ponownie. Obecne dane zostają bez zmian.',
  unreadable: 'Nie udało się odczytać pliku. Obecne dane zostają bez zmian.',
  'undo-changed': 'Sprawy zmieniły się w innej karcie, więc nie cofnięto wczytania.',
  'undo-failed': 'Nie udało się cofnąć wczytania. Zostają sprawy z kopii.',
};

type Props = {
  content: NoticeContent | null;
  onUndo: (item: Case) => void;
  onUndoRestore: (undo: UndoRestore) => void;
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
    case 'downloaded':
      return `Kopia trafiła do pobierania: ${content.name}. Sprawdź, czy jest w folderze z pobranymi plikami.`;
    case 'restored':
      return `Wczytano kopię. Liczba spraw: ${content.count}.`;
    case 'restore-undone':
      return 'Cofnięto wczytanie kopii. Poprzednie dane wróciły.';
    case 'problem':
      return PROBLEMS[content.reason];
  }
}

/** Element z role="status" jest na ekranie zawsze, bo czytniki ogłaszają dopiero zmianę jego treści. */
export function Notice({ content, onUndo, onUndoRestore, ref }: Props) {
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
      {content?.kind === 'restored' && (
        <button type="button" onClick={() => onUndoRestore(content.undo)}>
          Cofnij
        </button>
      )}
    </div>
  );
}
