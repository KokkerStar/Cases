/** Włącza pracę bez internetu. Bez niej aplikacja działa dalej, więc nigdy nie rzuca. */
export async function registerOffline(enabled: boolean): Promise<void> {
  if (!enabled || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
  } catch {
    // Na przykład zablokowane dane witryny: zostaje zwykła strona z sieci.
  }
}
