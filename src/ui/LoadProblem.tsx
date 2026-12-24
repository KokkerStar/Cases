import type { LoadResult } from '../storage/local.ts';
import { downloadRaw } from './download.ts';

type Failure = Extract<LoadResult, { ok: false }>;

const MESSAGES: Record<Failure['reason'], string> = {
  corrupt:
    'Nie udało się odczytać spraw, bo zapisane dane są uszkodzone. Aplikacja niczego nie zmieniła. Pobierz dane, żeby ich nie stracić, a potem wczytaj kopię w ustawieniach (koło zębate u góry).',
  'newer-version':
    'Te sprawy zapisała nowsza wersja Cases. Odśwież stronę. Jeśli to nie pomoże, pobierz dane i wczytaj kopię w ustawieniach (koło zębate u góry).',
  unavailable:
    'Przeglądarka blokuje zapis danych tej strony. Zezwól na dane witryny w ustawieniach i odśwież stronę.',
};

export function LoadProblem({ failure }: { failure: Failure }) {
  return (
    <div className="problem">
      <p role="alert">{MESSAGES[failure.reason]}</p>
      {failure.reason === 'newer-version' && (
        <button type="button" onClick={() => window.location.reload()}>
          Odśwież stronę
        </button>
      )}{' '}
      {failure.reason !== 'unavailable' && (
        <button type="button" onClick={() => downloadRaw(failure.raw)}>
          Pobierz dane
        </button>
      )}
    </div>
  );
}
