import { useEffect, useRef, useState } from 'react';
import {
  NOW_LIMIT,
  selectAttention,
  selectClosed,
  selectNow,
  selectStage,
  type Case,
  type CaseDraft,
  type Stage,
} from './domain/case.ts';
import { AddCase } from './ui/AddCase.tsx';
import { CaseList, editButtonId } from './ui/CaseList.tsx';
import { ClosedCases } from './ui/ClosedCases.tsx';
import { EditCase } from './ui/EditCase.tsx';
import { LoadProblem } from './ui/LoadProblem.tsx';
import { Notice, type NoticeContent } from './ui/Notice.tsx';
import { ReviewBar } from './ui/ReviewBar.tsx';
import { useCases, type ChangeProblem } from './ui/useCases.ts';

export function App() {
  const { loaded, today, add, edit, keep, close, reopen } = useCases();
  const [editing, setEditing] = useState<Case | null>(null);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  /** Nowy obiekt = przenieś fokus po narysowaniu ekranu. */
  const [focus, setFocus] = useState<{ on: 'notice' } | { on: 'case'; id: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const noticeBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focus === null) return;
    if (focus.on === 'notice') {
      // Komunikat jest przyklejony do góry okna, więc przewijanie tylko zgubiłoby miejsce na liście.
      noticeBox.current?.focus({ preventScroll: true });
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

  const nowCases = loaded.ok ? selectNow(loaded.cases) : [];
  const closedCases = loaded.ok ? selectClosed(loaded.cases) : [];
  const actions = { today, onEdit: setEditing, onClose: closeItem };
  return (
    <main>
      <h1 ref={heading} tabIndex={-1}>
        Cases
      </h1>
      {!loaded.ok && <LoadProblem failure={loaded} />}
      <AddCase disabled={!loaded.ok} nowCases={nowCases} onAdd={addCase} />
      <Notice ref={noticeBox} content={notice} onUndo={reopenItem} />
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
          <CaseList name="Teraz" cases={nowCases} limit={NOW_LIMIT} {...actions} />
          <CaseList name="Do załatwienia" cases={selectStage(loaded.cases, 'todo')} {...actions} />
          <CaseList name="Długoterminowe" cases={selectStage(loaded.cases, 'longterm')} {...actions} />
          <ClosedCases cases={closedCases} onReopen={reopenItem} />
        </>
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
