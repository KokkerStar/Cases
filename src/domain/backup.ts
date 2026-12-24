import { addDays, toLocalDate, type Case, type LocalDate } from './case.ts';

export const BACKUP_MAX_AGE_DAYS = 30;
/** Bez żadnej kopii miesiąc to za długo, więc pierwsze przypomnienie jest wcześniej. */
export const FIRST_BACKUP_AFTER_DAYS = 7;

/** never = nie ma jeszcze kopii, old = ostatnia jest za stara. */
export type BackupReminder = 'none' | 'never' | 'old';

export function backupReminder(
  cases: readonly Case[],
  lastBackup: LocalDate | null,
  today: LocalDate,
): BackupReminder {
  if (cases.length === 0) return 'none';
  // Data z przyszłości to skutek źle ustawionego zegara. Uznana za ważną wyciszyłaby przypomnienia.
  if (lastBackup !== null && lastBackup <= today) {
    return addDays(lastBackup, BACKUP_MAX_AGE_DAYS) < today ? 'old' : 'none';
  }
  const firstReminder = addDays(today, -FIRST_BACKUP_AFTER_DAYS);
  return cases.some((item) => toLocalDate(new Date(item.createdAt)) <= firstReminder) ? 'never' : 'none';
}
