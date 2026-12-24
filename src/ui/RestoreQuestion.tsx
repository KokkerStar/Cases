import { useEffect, useId, useRef, useState } from 'react';
import { toLocalDate, type Case } from '../domain/case.ts';
import type { BackupChoice } from './Backup.tsx';
import { formatDate } from './CaseDetails.tsx';
import { downloadRaw } from './download.ts';
import { takeSnapshot, type RestoreResult, type SwapProblem } from './useCases.ts';

type Props = {
  choice: BackupChoice;
  onDownload: () => void;
  /** expected = surowa treść, dla której okno pokazało liczby. */
  onRestore: (expected: string | null) => RestoreResult;
  onClose: () => void;
};

const FAILED =
  'Nie udało się wczytać kopii. Obecne dane zostają bez zmian. Możliwe, że w przeglądarce brakuje miejsca.';
const MESSAGES: Record<SwapProblem, string> = {
  changed: 'Sprawy zmieniły się w innej karcie. Sprawdź nowe liczby i potwierdź jeszcze raz.',
  invalid: FAILED,
  'write-failed': FAILED,
};

function counts(cases: readonly Case[]): string {
  return `${cases.length}, w tym zamknięte: ${cases.filter((item) => item.closedAt !== null).length}`;
}

export function RestoreQuestion({ choice, onDownload, onRestore, onClose }: Props) {
  // Okno powstaje po odczytaniu pliku, więc porównuje kopię ze stanem z tej chwili.
  const [current, setCurrent] = useState(takeSnapshot);
  const [problem, setProblem] = useState<SwapProblem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  // Na niskim ekranie komunikat jest pod widoczną częścią okna.
  useEffect(() => {
    if (problem !== null && dialog.current) dialog.current.scrollTop = dialog.current.scrollHeight;
  }, [problem, current]);

  function confirm() {
    if (current === null) return setProblem('write-failed');
    const result = onRestore(current.raw);
    if (result.ok) return;
    setProblem(result.reason);
    setCurrent(takeSnapshot());
  }

  function download() {
    const latest = takeSnapshot();
    setCurrent(latest);
    if (latest === null) return;
    if (latest.loaded.ok) onDownload();
    else downloadRaw(latest.loaded.raw);
  }

  const loaded = current?.loaded;
  const kept = new Set(choice.cases.map((item) => item.id));
  const lost = loaded?.ok ? loaded.cases.filter((item) => !kept.has(item.id)).length : 0;
  const savedOn = choice.exportedAt === null ? '' : `, zapisany ${formatDate(toLocalDate(new Date(choice.exportedAt)))}`;
  return (
    <dialog ref={dialog} aria-labelledby={`${id}-heading`} onClose={onClose}>
      <h2 id={`${id}-heading`}>Wczytać kopię?</h2>
      <p>{`Plik: ${choice.fileName}${savedOn}`}</p>
      <p>{`Sprawy w kopii: ${counts(choice.cases)}`}</p>
      {loaded?.ok && (
        <>
          <p>{`Sprawy w aplikacji: ${counts(loaded.cases)}`}</p>
          <p>Kopia zastąpi wszystkie obecne sprawy.</p>
          {lost > 0 && (
            <p>
              <strong>{`Obecne sprawy, których nie ma w kopii: ${lost}. Znikną po wczytaniu.`}</strong>
            </p>
          )}
        </>
      )}
      {loaded?.ok === false && (
        <p>
          <strong>
            {loaded.reason === 'newer-version' &&
              'Obecne dane zapisała nowsza wersja Cases, więc najpierw zamknij to okno i odśwież stronę. '}
            Obecnych danych nie da się odczytać. Najpierw je pobierz, jeśli mogą się przydać.
          </strong>
        </p>
      )}
      {(loaded?.ok === false || (loaded?.ok && loaded.cases.length > 0)) && (
        <button type="button" onClick={download}>
          {loaded.ok ? 'Pobierz obecne sprawy' : 'Pobierz obecne dane'}
        </button>
      )}
      <div className="actions">
        <button type="button" onClick={confirm}>
          {loaded?.ok === false ? 'Zastąp dane kopią' : 'Zastąp sprawy kopią'}
        </button>
        <button type="button" onClick={onClose}>
          Anuluj
        </button>
      </div>
      {problem !== null && (
        <p role="alert" className="problem">
          {MESSAGES[problem]}
        </p>
      )}
    </dialog>
  );
}
