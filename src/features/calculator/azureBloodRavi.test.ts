import { readFile } from 'node:fs/promises';
import { newestFirst } from '../../library/libraryOrder';
import { expect, it } from 'vitest';
import { DamageEngine } from '../../calc/damageEngine';
import { Heroes } from '../../assets/data/heroes';

const id = 'azure_blood_ravi';
const coldBlood = 'cold_blood_that_swallowed_the_sun';
const { s1, s3 } = Heroes[id].skills;
function engine(values = {}, artifact = 'noProc') {
  return new DamageEngine(id, artifact, {
    attack: 3000, targetDefense: 1200, molagoras1: 5, molagoras3: 5,
    casterMaxHP: 25000, casterCurrentHPPercent: 100, ...values,
  });
}

it('uses base S1 and bypasses reduction and sharing only for S3 vs heroes', () => {
  const mitigation = { damageReduction: 50, damageTransfer: 20 };
  const raw = 3000 * 1.871 * 1.3 / 5;
  expect(engine().getDamage(s1).normal).toBe(Math.round(raw * .8));
  expect(engine(mitigation).getDamage(s1).normal).toBe(Math.round(raw * .8 * .4));
  expect(engine(mitigation).getDamage(s3).normal).toBe(Math.round(raw * 1.7));
  expect(engine({ ...mitigation, targetIsHero: false }).getDamage(s3).normal).toBe(Math.round(raw * 1.7 * .4));
});

it('applies cumulative S2 thresholds to pre-cost current HP only when selected', () => {
  expect(engine().turnStartBuffs).toEqual({});
  for (const percent of [19,20,39,40,59,60,79,80,99,100]) {
    const calc = engine({ azureRaviTurnStart: true, casterCurrentHPPercent: percent, attackUp: true });
    expect(Boolean(calc.turnStartBuffs.azureRaviCritChance)).toBe(percent >= 20);
    expect(calc.form.casterNumberOfBuffs).toBe(Math.floor(percent / 20) + Number(percent < 80));
    expect(calc.form.increasedCritDamage).toBe(percent >= 40);
    expect(calc.form.casterHasExploitWeakness).toBe(percent >= 60);
    expect(calc.form.attackUpGreat).toBe(percent >= 80);
    expect(calc.form.attackUp).toBe(percent < 80);
    expect(calc.form.casterHasIncreasePenetrationGreater).toBe(percent >= 100);
  }
  expect(engine({azureRaviTurnStart:true}).getDamage(s3)).toEqual(engine({
    increasedCritDamage:true, casterHasExploitWeakness:true, attackUpGreat:true, casterHasIncreasePenetrationGreater:true,
  }).getDamage(s3));
});

it('scales normal and soulburn S1 by 6% per buff and excludes sets and elemental advantage', () => {
  const raw = 3000 * 1.871 * 1.3 / 5;
  const calc = engine({ azureRaviCritChance: true, casterHasBarrier: true });
  expect(calc.getDamage(s1).normal).toBe(Math.round(raw * .8 * 1.12));
  expect(calc.getDamage(s1, true).normal).toBe(Math.round(raw * 1.2 * 1.12));
  expect(calc.getDamage(s3)).toEqual(engine().getDamage(s3));
  expect(engine({ azureRaviTurnStart: true, attackUp: true, casterHasIncreasePenetration: true,
    elementalAdvantage: true, penetrationSet: true, torrentSetStack: 3 }).form.casterNumberOfBuffs).toBe(5);
});

it('uses Cold Blood HP scaling once for the S2 cost', () => {
  for (const [artifactLevel, cost] of [[0,10500],[15,10750],[30,11000]]) {
    expect(engine({azureRaviTurnStart:true, artifactLevel}, coldBlood).turnStartSummary).toContain(String(cost));
  }
});

it('includes the two new library entries with their artwork', async () => {
  for (const [group, code] of [['heroes', id], ['artifacts', coldBlood]]) {
    const rows = JSON.parse(await readFile(new URL('../../../public/library/' + group + '.json', import.meta.url), 'utf8'));
    expect(newestFirst(rows)[0]).toMatchObject({ code: code.replaceAll('_', '-'), role: 'thief', artwork: expect.any(String) });
  }
});
