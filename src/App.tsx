import { useEffect, useRef, useState } from 'react';
import { NOW_LIMIT, selectStage, type Case, type CaseDraft } from './domain/case.ts';
import { AddCase } from './ui/AddCase.tsx';
import { CaseList, editButtonId } from './ui/CaseList.tsx';
import { EditCase } from './ui/EditCase.tsx';
import { LoadProblem } from './ui/LoadProblem.tsx';
import { useCases } from './ui/useCases.ts';

export function App() {
  const { loaded, add, edit, close } = useCases();
  const [editing, setEditing] = useState<Case | null>(null);
  /** Nowy obiekt = przenieś fokus po narysowaniu ekranu. */
  const [focus, setFocus] = useState<{ caseId: string } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focus === null) return;
    (document.getElementById(editButtonId(focus.caseId)) ?? heading.current)?.focus();
  }, [focus]);

  function finishEditing(item: Case) {
    setEditing(null);
    setFocus({ caseId: item.id });
  }

  function saveEdit(item: Case, draft: CaseDraft, postponeId: string | null) {
    const result = edit(item, draft, postponeId);
    if (result.ok) finishEditing(item);
    return result;
  }

  const actions = { onEdit: setEditing, onClose: (item: Case) => close(item.id) };
  return (
    <main>
      <h1 ref={heading} tabIndex={-1}>
        Cases
      </h1>
      {!loaded.ok && <LoadProblem failure={loaded} />}
      <AddCase disabled={!loaded.ok} onAdd={add} />
      {loaded.ok && (
        <>
          {loaded.cases.length === 0 && <p>Nie masz jeszcze żadnych spraw.</p>}
          <CaseList name="Teraz" cases={selectStage(loaded.cases, 'now')} limit={NOW_LIMIT} {...actions} />
          <CaseList name="Do załatwienia" cases={selectStage(loaded.cases, 'todo')} {...actions} />
          <CaseList name="Długoterminowe" cases={selectStage(loaded.cases, 'longterm')} {...actions} />
        </>
      )}
      {editing !== null && (
        <EditCase
          item={editing}
          onSave={(draft, postponeId) => saveEdit(editing, draft, postponeId)}
          onClose={() => finishEditing(editing)}
        />
      )}
    </main>
  );
}
