import { useEffect, useRef, useState } from 'react';
import {
  selectAttention,
  selectClosed,
  selectNow,
  selectOpen,
  type Case,
  type CaseDraft,
  type Stage,
} from './domain/case.ts';
import { AddCase } from './ui/AddCase.tsx';
import { Backup, BackupReminderBar, type BackupChoice } from './ui/Backup.tsx';
import { CaseList, editButtonId } from './ui/CaseList.tsx';
import { ClosedCases } from './ui/ClosedCases.tsx';
import { EditCase } from './ui/EditCase.tsx';
import { LoadProblem } from './ui/LoadProblem.tsx';
import { Notice, type NoticeContent } from './ui/Notice.tsx';
import { RestoreQuestion } from './ui/RestoreQuestion.tsx';
import { ReviewBar } from './ui/ReviewBar.tsx';
import { Settings, SettingsButton } from './ui/Settings.tsx';
import { useCases, type ChangeProblem, type UndoRestore } from './ui/useCases.ts';

export function App() {
  const { loaded, today, add, edit, keep, close, reopen, backup } = useCases();
  const [editing, setEditing] = useState<Case | null>(null);
  const [restoring, setRestoring] = useState<BackupChoice | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  /** Nowy obiekt = przenieś fokus po narysowaniu ekranu. */
  const [focus, setFocus] = useState<{ on: 'notice' } | { on: 'case'; id: string } | { on: 'settings' } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const noticeBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focus === null) return;
    if (focus.on === 'notice') {
      // Komunikat jest przyklejony do góry okna, więc przewijanie tylko zgubiłoby miejsce na liście.
      noticeBox.current?.focus({ preventScroll: true });
    } else if (focus.on === 'settings') {
      settingsButton.current?.focus();
    } else {
      (document.getElementById(editButtonId(focus.id)) ?? heading.current)?.focus();
    }
  }, [focus]);

  function finishEditing(item: Case) {
    setEditing(null);
    setFocus({ on: 'case', id: item.id });
  }

  function addCase(title: string, stage: Stage, postponeId: string | null) {
    const result = add(title, stage, postponeId);
    if (result.ok) setNotice(null);
    return result;
  }

  function saveEdit(item: Case, draft: CaseDraft, postponeId: string | null) {
    const result = edit(item, draft, postponeId);
    if (result.ok) {
      setNotice(null);
      finishEditing(item);
    }
    return result;
  }

  function showProblem(reason: ChangeProblem) {
    // Nieudany odczyt opisuje już LoadProblem.
    setNotice(reason === 'not-loaded' ? null : { kind: 'problem', reason: reason === 'gone' ? 'gone' : 'failed' });
    setFocus({ on: 'notice' });
  }

  function keepItem(item: Case) {
    const result = keep(item.id);
    if (!result.ok) return showProblem(result.reason);
    setNotice({ kind: 'kept', item, reviewOn: result.reviewOn });
    setFocus({ on: 'notice' });
  }

  function moveItem(item: Case, stage: Stage, postponeId: string | null) {
    const result = edit(item, { ...item, stage }, postponeId);
    if (result.ok) {
      setNotice({ kind: 'moved', item, stage });
      setFocus({ on: 'notice' });
    } else if (result.reason !== 'now-full') {
      showProblem(result.reason);
    }
    return result;
  }

  function closeItem(item: Case) {
    const result = close(item.id);
    if (!result.ok) return showProblem(result.reason);
    setNotice({ kind: 'closed', item });
    setFocus({ on: 'notice' });
  }

  function reopenItem(item: Case) {
    const result = reopen(item.id);
    if (!result.ok) return showProblem(result.reason);
    setNotice({ kind: 'reopened', item, stage: result.stage });
    setFocus({ on: 'case', id: item.id });
  }

  function downloadBackup() {
    const name = backup.download();
    setSettingsOpen(false);
    // Nieudany odczyt opisuje już LoadProblem.
    setNotice(name === null ? null : { kind: 'downloaded', name });
    setFocus({ on: 'notice' });
  }

  function restoreBackup(choice: BackupChoice, expected: string | null) {
    const result = backup.restore(choice.cases, expected);
    if (result.ok) {
      setRestoring(null);
      setNotice({ kind: 'restored', count: choice.cases.length, undo: result.undo });
      setFocus({ on: 'notice' });
    }
    return result;
  }

  function undoRestore(step: UndoRestore) {
    const result = backup.undo(step);
    if (result.ok) setNotice({ kind: 'restore-undone' });
    else setNotice({ kind: 'problem', reason: result.reason === 'changed' ? 'undo-changed' : 'undo-failed' });
    setFocus({ on: 'notice' });
  }

  const nowCases = loaded.ok ? selectNow(loaded.cases) : [];
  const closedCases = loaded.ok ? selectClosed(loaded.cases) : [];
  const actions = { today, onEdit: setEditing, onClose: closeItem };
  return (
    <main>
      <header>
        <h1 ref={heading} tabIndex={-1}>
          Cases
        </h1>
        <SettingsButton ref={settingsButton} onClick={() => setSettingsOpen(true)} />
      </header>
      {!loaded.ok && <LoadProblem failure={loaded} />}
      <AddCase disabled={!loaded.ok} nowCases={nowCases} onAdd={addCase} />
      <Notice ref={noticeBox} content={notice} onUndo={reopenItem} onUndoRestore={undoRestore} />
      <BackupReminderBar reminder={backup.reminder} onDownload={downloadBackup} />
      {loaded.ok && (
        <>
          <ReviewBar
            cases={selectAttention(loaded.cases, today)}
            nowCases={nowCases}
            today={today}
            onKeep={keepItem}
            onMove={moveItem}
            onClose={closeItem}
          />
          {loaded.cases.length === 0 && <p>Nie masz jeszcze żadnych spraw.</p>}
          {loaded.cases.length > 0 && loaded.cases.length === closedCases.length && (
            <p>Nie masz otwartych spraw.</p>
          )}
          <CaseList cases={selectOpen(loaded.cases)} nowCount={nowCases.length} {...actions} />
          <ClosedCases cases={closedCases} onReopen={reopenItem} />
        </>
      )}
      {settingsOpen && (
        <Settings
          onClose={() => {
            setSettingsOpen(false);
            setFocus({ on: 'settings' });
          }}
        >
          <Backup
            lastBackup={backup.lastBackup}
            persisted={backup.persisted}
            canDownload={loaded.ok && loaded.cases.length > 0}
            canRestore={loaded.ok || loaded.reason !== 'unavailable'}
            onDownload={downloadBackup}
            onChoose={(choice) => {
              setSettingsOpen(false);
              setRestoring(choice);
            }}
            onProblem={(reason) => {
              setSettingsOpen(false);
              setNotice({ kind: 'problem', reason });
              setFocus({ on: 'notice' });
            }}
          />
        </Settings>
      )}
      {restoring !== null && (
        <RestoreQuestion
          choice={restoring}
          onDownload={backup.download}
          onRestore={(expected) => restoreBackup(restoring, expected)}
          onClose={() => {
            setRestoring(null);
            setFocus({ on: 'settings' });
          }}
        />
      )}
      {editing !== null && (
        <EditCase
          item={editing}
          nowCases={nowCases}
          onSave={(draft, postponeId) => saveEdit(editing, draft, postponeId)}
          onClose={() => finishEditing(editing)}
        />
      )}
    </main>
  );
}
