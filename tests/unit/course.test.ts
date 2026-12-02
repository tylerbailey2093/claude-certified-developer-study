import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/data/course';
import { OBJECTIVES } from '../../src/lib/blueprint';

describe('course order', () => {
  it('covers every exam objective exactly once', () => {
    const ids = LESSONS.map((l) => l.id).sort();
    expect(ids).toEqual(OBJECTIVES.map((o) => o.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('numbers lessons 1..n in order', () => {
    expect(LESSONS.map((l) => l.number)).toEqual(LESSONS.map((_, i) => i + 1));
  });
});
