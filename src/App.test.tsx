import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { App } from './App.tsx';

test('pokazuje nagłówek i pusty stan', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Cases');
  expect(screen.getByText('Nie masz jeszcze żadnych spraw.')).toBeDefined();
});
