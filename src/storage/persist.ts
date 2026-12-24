/** Czy przeglądarka obiecała nie usuwać danych sama. Brak API i błąd znaczą „nie”. */
export async function isPersisted(): Promise<boolean> {
  try {
    return await navigator.storage.persisted();
  } catch {
    return false;
  }
}

/** Prosi o trwały zapis. Firefox pokazuje wtedy pytanie, inne przeglądarki decydują same. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
