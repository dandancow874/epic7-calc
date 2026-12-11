import { describe, expect, it } from 'vitest';
import { solveOpeningSpeeds } from './speedSolver';

const enemies = [{ label: '敌方1速', cr: 93 }];
const options = { displayTolerance: true };
const otherAllies = [{ speed: 229, cr: 62 }, { speed: 166, cr: 46 }];

describe('opening speed inference', () => {
  it('preserves ordinary speed inference when no opening CR is set', () => {
    const allies = [{ speed: 357, cr: 100 }, ...otherAllies];
    const result = solveOpeningSpeeds(allies, enemies, options);
    expect(result.results[0].mode).toBe(337);
    expect(result.results[0].p95).toEqual([326, 349]);
    expect(solveOpeningSpeeds([{ ...allies[0], openingCr: 0 }, ...otherAllies], enemies, options)).toEqual(result);
  });

  it('uses Zio panel speed plus opening CR without scaling his random CR', () => {
    const result = solveOpeningSpeeds([{ speed: 250, cr: 100, openingCr: 30 }, ...otherAllies], enemies, options);
    expect(result.timeRange[0]).toBeCloseTo(0.26);
    expect(result.timeRange[1]).toBeCloseTo(0.275);
    expect(result.results[0].mode).toBe(341);
    expect(result.results[0].p95).toEqual([327, 356]);
  });

  it('accounts for opening CR when that ally is not the timeline anchor', () => {
    const result = solveOpeningSpeeds([
      { speed: 229, cr: 62 },
      { speed: 250, cr: 99, openingCr: 30 },
      { speed: 166, cr: 46 },
    ], enemies, options);
    expect(result.timeRange[0]).toBeGreaterThanOrEqual(0.256);
    expect(result.timeRange[1]).toBeLessThanOrEqual(0.28);
    expect(result.results[0].min).toBeGreaterThanOrEqual(319);
    expect(result.results[0].max).toBeLessThanOrEqual(368);
  });
});
