import { describe, expect, it } from 'vitest';
import { cn } from './index';

describe('cn (shadcn class-name helper)', () => {
  it('joins class names and drops falsy values', () => {
    expect(cn('a', false, undefined, null, 'c')).toBe('a c');
  });

  it('supports arrays and conditional objects', () => {
    expect(cn(['a', { b: true, c: false }])).toBe('a b');
  });

  it('lets the later Tailwind utility win when two conflict', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });

  it('knows the design-system radius and shadow tokens', () => {
    expect(cn('rounded-ctl border', 'rounded-in')).toBe('border rounded-in');
    expect(cn('rounded-card', 'rounded-full')).toBe('rounded-full');
    expect(cn('shadow-card', 'shadow-pop')).toBe('shadow-pop');
  });
});
