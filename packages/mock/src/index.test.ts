import { APP_NAME } from '@orqivo/shared';
import { expect, it } from 'vitest';
import * as mock from './index';

it('resolves a sibling workspace package by name (TS source, no build step)', () => {
  expect(APP_NAME).toBe('Orqivo');
  expect(mock).toBeTypeOf('object');
});
