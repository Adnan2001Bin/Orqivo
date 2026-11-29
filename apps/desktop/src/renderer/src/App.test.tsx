// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App placeholder', () => {
  it('renders the Orqivo heading inside the main landmark', async () => {
    render(<App />);
    const heading = await screen.findByRole('heading', { level: 1, name: 'Orqivo' });
    expect(screen.getByRole('main').contains(heading)).toBe(true);
  });
});
