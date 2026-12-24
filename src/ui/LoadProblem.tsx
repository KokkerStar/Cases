import type { LoadResult } from '../storage/local.ts';

type Failure = Extract<LoadResult, { ok: false }>;

const MESSAGES: Record<Failure['reason'], string> = {
  corrupt:
    'Nie udało się odczytać spraw, bo zapisane dane są uszkodzone. Aplikacja niczego nie zmieniła. Pobierz dane, żeby ich nie stracić.',
  'newer-version':
    'Te sprawy zapisała nowsza wersja Cases. Odśwież stronę. Jeśli to nie pomoże, pobierz dane.',
  unavailable:
    'Przeglądarka blokuje zapis danych tej strony. Zezwól na dane witryny w ustawieniach i odśwież stronę.',
};

function downloadRaw(raw: string) {
  const link = document.createElement('a');
  // Adresu nie zwalniamy: zbyt wczesne revokeObjectURL mogłoby przerwać ratowanie danych.
  link.href = URL.createObjectURL(new Blob([raw], { type: 'text/plain;charset=utf-8' }));
  link.download = 'cases-surowe-dane.txt';
  link.click();
}

export function LoadProblem({ failure }: { failure: Failure }) {
  return (
    <div className="problem">
      <p role="alert">{MESSAGES[failure.reason]}</p>
      {failure.reason !== 'unavailable' && (
        <button type="button" onClick={() => downloadRaw(failure.raw)}>
          Pobierz dane
        </button>
      )}
    </div>
  );
}
