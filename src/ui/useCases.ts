import { useState } from 'react';
import { loadCases, type LoadResult } from '../storage/local.ts';

export function useCases(): { loaded: LoadResult } {
  const [loaded] = useState(loadCases);
  return { loaded };
}
