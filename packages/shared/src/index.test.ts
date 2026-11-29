import { expect, it } from 'vitest';
import { APP_NAME } from './index';

it('exports the product name used across the app', () => {
  expect(APP_NAME).toBe('Orqivo');
});
