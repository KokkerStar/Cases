import { useId, useRef } from 'react';
import type { BackupReminder } from '../domain/backup.ts';
import type { Case, LocalDate } from '../domain/case.ts';
import { parseBackup } from '../storage/format.ts';
import { formatDate } from './CaseDetails.tsx';

export const RESTORE_BUTTON_ID = 'restore-backup';
/** Kopia tekstowych spraw nigdy tyle nie waży, a czytanie wielkiego pliku zawiesiłoby kartę. */
const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Sprawdzona kopia, która czeka na potwierdzenie. */
export type BackupChoice = { fileName: string; cases: Case[]; exportedAt: string | null };
export type FileProblem = 'corrupt' | 'newer-version' | 'unreadable';

async function readBackup(file: File): Promise<BackupChoice | FileProblem> {
  if (file.size > MAX_FILE_BYTES) return 'corrupt';
  let text: string;
  try {
    text = await file.text();
  } catch {
    return 'unreadable';
  }
  const result = parseBackup(text);
  if (!result.ok) return result.reason;
  return { fileName: file.name, cases: result.cases, exportedAt: result.exportedAt };
}

const REMINDERS: Record<Exclude<BackupReminder, 'none'>, string> = {
  never: 'Nie masz jeszcze kopii spraw.',
  old: 'Ostatnia kopia spraw ma ponad 30 dni.',
};

export function BackupReminderBar({ reminder, onDownload }: { reminder: BackupReminder; onDownload: () => void }) {
  if (reminder === 'none') return null;
  return (
    <div className="reminder">
      <p>{REMINDERS[reminder]}</p>
      <button type="button" onClick={onDownload}>
        Pobierz kopię teraz
      </button>
    </div>
  );
}

type Props = {
  lastBackup: LocalDate | null;
  persisted: boolean;
  canDownload: boolean;
  canRestore: boolean;
  onDownload: () => void;
  onChoose: (choice: BackupChoice) => void;
  onProblem: (reason: FileProblem) => void;
};

export function Backup({ lastBackup, persisted, canDownload, canRestore, onDownload, onChoose, onProblem }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  async function choose(field: HTMLInputElement) {
    const file = field.files?.[0];
    if (file === undefined) return;
    const result = await readBackup(file);
    // Bez wyczyszczenia ponowny wybór tego samego pliku nie wywołałby zdarzenia.
    field.value = '';
    if (typeof result === 'string') onProblem(result);
    else onChoose(result);
  }

  return (
    <section className="backup" aria-labelledby={id}>
      <h2 id={id}>Kopia zapasowa</h2>
      <p>{lastBackup === null ? 'Nie masz jeszcze kopii.' : `Ostatnia kopia: ${formatDate(lastBackup)}`}</p>
      <p>
        {persisted
          ? 'Przeglądarka nie usunie tych danych sama.'
          : 'Przeglądarka może usunąć dane tej strony, na przykład gdy zabraknie miejsca. Kopia przed tym chroni.'}
      </p>
      <div className="actions">
        <button type="button" disabled={!canDownload} onClick={onDownload}>
          Pobierz kopię
        </button>
        <button id={RESTORE_BUTTON_ID} type="button" disabled={!canRestore} onClick={() => input.current?.click()}>
          Wczytaj kopię
        </button>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        aria-label="Plik z kopią"
        accept=".json,.txt"
        onChange={(event) => void choose(event.currentTarget)}
      />
    </section>
  );
}
