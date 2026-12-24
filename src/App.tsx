import { NOW_LIMIT, selectStage } from './domain/case.ts';
import { AddCase } from './ui/AddCase.tsx';
import { CaseList } from './ui/CaseList.tsx';
import { LoadProblem } from './ui/LoadProblem.tsx';
import { useCases } from './ui/useCases.ts';

export function App() {
  const { loaded, add } = useCases();
  return (
    <main>
      <h1>Cases</h1>
      {!loaded.ok && <LoadProblem failure={loaded} />}
      <AddCase disabled={!loaded.ok} onAdd={add} />
      {loaded.ok && (
        <>
          {loaded.cases.length === 0 && <p>Nie masz jeszcze żadnych spraw.</p>}
          <CaseList name="Teraz" cases={selectStage(loaded.cases, 'now')} limit={NOW_LIMIT} />
          <CaseList name="Do załatwienia" cases={selectStage(loaded.cases, 'todo')} />
          <CaseList name="Długoterminowe" cases={selectStage(loaded.cases, 'longterm')} />
        </>
      )}
    </main>
  );
}
