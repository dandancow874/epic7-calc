import { describe, expect, it } from 'vitest';
import { newestFirst } from './libraryOrder';

describe('library release order', () => {
  it('puts appended new entries first without changing the source order', () => {
    const entries = [
      { code: 'older', publishDate: '2026-10-30 11:00:00' },
      { code: 'unknown', publishDate: null },
      { code: 'new', publishDate: '2026-11-26 00:00:00' },
    ];
    expect(newestFirst(entries).map((entry) => entry.code)).toEqual(['new', 'older', 'unknown']);
    expect(entries.map((entry) => entry.code)).toEqual(['older', 'unknown', 'new']);
  });

  it('preserves ties and puts missing or invalid dates last', () => {
    const entries = [
      { code: 'missing', publishDate: null },
      { code: 'first', publishDate: '2026-11-26 00:00:00' },
      { code: 'invalid', publishDate: 'not a date' },
      { code: 'second', publishDate: '2026-11-26T00:00:00' },
    ];
    expect(newestFirst(entries).map((entry) => entry.code)).toEqual(['first', 'second', 'missing', 'invalid']);
  });
});
