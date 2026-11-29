// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createAppHistory } from './history';

describe('createAppHistory', () => {
  it('uses hash URLs when the page is loaded from file: (packaged Electron)', () => {
    expect(createAppHistory('file:').createHref('/agents')).toMatch(/#\/agents$/);
  });

  it('uses normal paths on the browser dev server', () => {
    expect(createAppHistory('http:').createHref('/agents')).toBe('/agents');
  });
});
