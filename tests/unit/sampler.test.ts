import { describe, expect, it } from 'vitest';
import { allQuestions } from '../../src/lib/bank/bank';
import { allocate, drawExam, drawWeighted, filterBank } from '../../src/lib/bank/sampler';
import { mulberry32 } from '../../src/lib/bank/shuffle';
import { MOCK_COMPOSITION, MOCK_COMPOSITION_V11, OBJECTIVES, guideVersionFor } from '../../src/lib/blueprint';

const bank = allQuestions();

describe('allocate', () => {
  it('always sums to n and stays within one of the exact share', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 200; i++) {
      const w = [8.6, 7.4, 6.8, 4.1, 3.4, 2.8];
      const a = allocate(17, w, rng);
      expect(a.reduce((s, x) => s + x, 0)).toBe(17);
      const total = w.reduce((s, x) => s + x, 0);
      a.forEach((x, j) => expect(Math.abs(x - (17 * w[j]) / total)).toBeLessThan(1));
    }
  });
});

describe('drawExam over 1,000 seeds', () => {
  const draws = Array.from({ length: 1000 }, (_, i) => drawExam(bank, { rng: mulberry32(i + 1) }));

  it('draws exactly 53 unique items with exact domain counts', () => {
    for (const d of draws) {
      expect(d).toHaveLength(53);
      expect(new Set(d.map((q) => q.id)).size).toBe(53);
      for (const [dom, n] of Object.entries(MOCK_COMPOSITION)) {
        expect(d.filter((q) => q.domain === Number(dom)).length).toBe(n);
      }
    }
  });

  it('gives Claude Application Design 4 or 5 items every time', () => {
    for (const d of draws) {
      const n = d.filter((q) => q.objective === 'claude-application-design').length;
      expect(n === 4 || n === 5).toBe(true);
    }
  });

  it('includes every objective weighted 2.5%+ in at least 95% of draws', () => {
    for (const o of OBJECTIVES.filter((o) => o.weight >= 2.5)) {
      const hits = draws.filter((d) => d.some((q) => q.objective === o.id)).length;
      expect(hits, o.id).toBeGreaterThanOrEqual(950);
    }
  });

  it('never draws retired items', () => {
    for (const d of draws) expect(d.every((q) => q.status !== 'retired')).toBe(true);
  });

  it('is reproducible from its seed', () => {
    const a = drawExam(bank, { rng: mulberry32(99) }).map((q) => q.id);
    const b = drawExam(bank, { rng: mulberry32(99) }).map((q) => q.id);
    expect(a).toEqual(b);
  });
});

describe('drawExam v1.1 (Dec 7, 2026 format)', () => {
  it('draws exactly 70 unique items with the v1.1 domain counts', () => {
    for (let i = 0; i < 300; i++) {
      const d = drawExam(bank, { rng: mulberry32(i + 1) }, 70, 'v1.1');
      expect(d).toHaveLength(70);
      expect(new Set(d.map((q) => q.id)).size).toBe(70);
      for (const [dom, n] of Object.entries(MOCK_COMPOSITION_V11)) {
        expect(d.filter((q) => q.domain === Number(dom)).length).toBe(n);
      }
    }
  });

  it('draws only reviewed, non-practice-only items', () => {
    for (let i = 0; i < 100; i++)
      for (const q of drawExam(bank, { rng: mulberry32(i + 1) }, 70, 'v1.1')) {
        expect(q.status, q.id).toBe('active');
        expect(q.tags).not.toContain('practice-only');
      }
  });

  it('repeats nothing while a domain still has unseen items', () => {
    // First mock taken before the reserve existed: everything but reserved items could have been drawn.
    const old = bank.filter((q) => !q.tags.includes('mock-reserve'));
    for (let i = 0; i < 60; i++) {
      const first = new Set(drawExam(old, { rng: mulberry32(i + 1) }, i % 2 ? 53 : 70, 'v1.0').map((q) => q.id));
      const second = drawExam(bank, { rng: mulberry32(i + 500), seen: first }, 70, 'v1.1');
      expect(second.filter((q) => first.has(q.id))).toHaveLength(0);
    }
  });

  it('keeps reserved items out of practice and short mocks until they are seen', () => {
    const reserved = bank.filter((q) => q.tags.includes('mock-reserve'));
    expect(reserved.length).toBeGreaterThan(30);
    expect(filterBank(bank, {}).some((q) => q.tags.includes('mock-reserve'))).toBe(false);
    expect(filterBank(bank, {}, new Set([reserved[0].id])).map((q) => q.id)).toContain(reserved[0].id);
    expect(drawWeighted(bank, 300, { rng: mulberry32(1) }).some((q) => q.tags.includes('mock-reserve'))).toBe(false);
    for (let s = 1; s <= 50; s++) expect(drawExam(bank, { rng: mulberry32(s) }, 20, 'v1.1')).toHaveLength(20);
    expect(drawExam(bank, { rng: mulberry32(1) }, 20, 'v1.1').some((q) => q.tags.includes('mock-reserve'))).toBe(false);
  });

  it('picks the guide version from the appointment date', () => {
    expect(guideVersionFor('2026-12-06')).toBe('v1.0');
    expect(guideVersionFor('2026-12-07')).toBe('v1.1');
    expect(guideVersionFor(undefined)).toBe('v1.1');
  });
});

describe('drawWeighted', () => {
  it('returns n distinct items', () => {
    const d = drawWeighted(bank, 20, { rng: mulberry32(3) });
    expect(new Set(d.map((q) => q.id)).size).toBe(20);
  });
});

describe('mini mock', () => {
  it('draws exactly the requested count for short exams', () => {
    for (let s = 1; s <= 300; s++) {
      expect(drawExam(bank, { rng: mulberry32(s) }, 20)).toHaveLength(20);
    }
  });
});
