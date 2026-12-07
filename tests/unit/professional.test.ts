import { describe, expect, it } from 'vitest';
import { PRO, PRO_AREA, PRO_NOTES, splitConf } from '../../src/data/professional';
import { OBJECTIVE_BY_ID } from '../../src/lib/blueprint';

describe('Developer Professional data', () => {
  it('matches the official guide: 8 areas summing to 100%, 25 skills, 70 items', () => {
    expect(PRO.domains).toHaveLength(8);
    expect(PRO.domains.reduce((s, d) => s + d.weight, 0)).toBe(100);
    expect(PRO.skills).toHaveLength(25);
    expect(PRO.format).toMatchObject({ items: 70, scored: 60, minutes: 120, cut: 720, fee_usd: 175 });
  });
  it('every area has a plain name and skills; every skill has notes and real lessons', () => {
    for (const d of PRO.domains) {
      expect(PRO_AREA[d.n]?.name).toBeTruthy();
      expect(PRO.skills.some((s) => s.domain === d.n)).toBe(true);
    }
    for (const s of PRO.skills) {
      expect(PRO_NOTES[s.name]?.length, s.name).toBeGreaterThan(0);
      for (const id of s.maps_to) expect(OBJECTIVE_BY_ID.has(id), `${s.name} -> ${id}`).toBe(true);
    }
    expect(Object.keys(PRO_NOTES).sort()).toEqual(PRO.skills.map((s) => s.name).sort());
  });
  it('splits a trailing confidence marker and leaves plain notes alone', () => {
    expect(splitConf('Use the sandbox [Certain].')).toEqual({ text: 'Use the sandbox.', conf: 'Certain' });
    expect(splitConf('No marker here.')).toEqual({ text: 'No marker here.' });
  });
  it('notes use no em dashes', () => {
    for (const notes of Object.values(PRO_NOTES)) for (const n of notes) expect(n).not.toContain('—');
  });
});
