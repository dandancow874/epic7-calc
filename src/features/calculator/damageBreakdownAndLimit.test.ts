import { describe, expect, it } from 'vitest';
import { DamageEngine } from '../../calc/damageEngine';
import { Heroes } from '../../assets/data/heroes';
import { HitType, Skill } from '../../app/models/skill';
import { mergeCalculatorValues } from './mergeCalculatorValues';
import { compareArtifact } from './artifactComparison';

const base = { attack: 5000, critDamage: 350, casterMaxHP: 30000, casterDefense: 2000,
  targetMaxHP: 10000, targetDefense: 1000, artifactLevel: 30 };
const engine = (hero = 'abigail', values = {}, artifact = 'noProc') => new DamageEngine(hero, artifact, { ...base, ...values });

describe('universal direct/additional damage breakdown', () => {
  it('keeps a pure direct skill compact', () => {
    const row = engine().getDamage(Heroes.abigail.skills.s1);
    expect(row.breakdown).toBeUndefined();
    expect(row.crit).toBeGreaterThan(0);
  });

  it.each(['s1', 's1_bis', 's3'])('splits Fairy Tale damage on Harsetti %s by actual trigger', id => {
    const hero = Heroes.harsetti;
    const plain = engine('harsetti').getDamage(hero.skills[id]);
    const active = engine('harsetti', { extraDualOrCounter: true }, 'fairy_tale_for_a_nightmare').getDamage(hero.skills[id]);
    expect(active.breakdown!.direct.crit).toBe(plain.crit);
    expect(active.breakdown!.other.crit).toBe(2000);
    expect(active.crit).toBe(plain.crit! + 2000);
    if (id === 's1_bis') {
      expect(engine('harsetti', {}, 'fairy_tale_for_a_nightmare').getDamage(hero.skills[id]).crit).toBe(active.crit);
    } else {
      expect(engine('harsetti', {}, 'fairy_tale_for_a_nightmare').getDamage(hero.skills[id]).crit).toBe(plain.crit);
    }
  });

  it('only gives Winter fixed damage to critical hits, not crush, normal or miss', () => {
    const row = engine('ae_winter').getDamage(Heroes.ae_winter.skills.s3);
    expect(row.breakdown!.other).toEqual({ crit: 5000, crush: 0, normal: 0, miss: 0 });
  });

  it('does not give Rimuru fixed damage to a miss', () => {
    const row = engine('rimuru').getDamage(Heroes.rimuru.skills.s3);
    expect(row.breakdown!.other.normal).toBe(5000);
    expect(row.breakdown!.other.miss).toBe(0);
  });

  it('splits both of Young Senya’s fixed HP sources without losing either', () => {
    const row = engine('young_senya', { allyMaxHP: 20000 }).getDamage(Heroes.young_senya.skills.s2);
    expect(row.breakdown!.other.normal).toBe(7500);
    expect(row.breakdown!.other.miss).toBe(0);
  });

  it('all heroes and soulburn variants have finite totals equal to their displayed parts', () => {
    for (const hero of Object.keys(Heroes)) {
      for (const row of engine(hero, { casterHasBzzt: true, targetInjuries: 3000,
        targetBurnDetonate: 2, targetBombDetonate: 1 }, 'uberius_tooth').updateDamages()) {
        for (const hit of Object.values(HitType)) {
          if (row[hit] == null) continue;
          expect(Number.isFinite(row[hit]), `${hero}/${row.skill}/${hit}`).toBe(true);
          if (!row.breakdown) continue;
          const parts = row.breakdown;
          const sum = Number(parts.direct[hit]) + Number(parts.detonate[hit]) + Number(parts.other[hit])
            + (parts.additional ?? []).reduce((total, part) => total + Number(part.values[hit]), 0);
          expect(row[hit], `${hero}/${row.skill}/${hit}`).toBe(sum);
        }
      }
    }
  });
});

describe('defender maximum-HP damage limit', () => {
  it('0 disables the cap, 35 caps direct damage at 35% max HP, and smaller hits remain unchanged', () => {
    const skill = Heroes.abigail.skills.s1;
    const plain = engine().getDamage(skill);
    expect(engine('abigail', { damageLimit: 0 }).getDamage(skill)).toEqual(plain);
    const capped = engine('abigail', { damageLimit: 35 }).getDamage(skill);
    expect(capped.crit).toBe(3500);
    expect(capped.normal).toBe(Math.min(plain.normal!, 3500));
    expect(capped.miss).toBe(Math.min(plain.miss!, 3500));
  });

  it('uses battle maximum HP with buffs, not current HP or barrier', () => {
    const calc = engine('abigail', { attack: 20000, damageLimit: 35, targetDivinityStack: 4,
      targetLingeringFragranceStack: 2, targetCurrentHP: 1000, targetBarrier: 99999 });
    expect(calc.form.targetFinalMaxHP()).toBeCloseTo(19800);
    expect(calc.getDamage(Heroes.abigail.skills.s1).crit).toBe(6930);
  });

  it('shares damage after the cap and still applies the cap to attacks that ignore sharing', () => {
    const shared = engine('abigail', { damageLimit: 35, damageTransfer: 20 });
    expect(shared.getDamage(Heroes.abigail.skills.s1).crit).toBe(2800);
    const skill = new Skill({ ...Heroes.abigail.skills.s1, ignoreDamageTransfer: () => true });
    expect(shared.getDamage(skill).crit).toBe(3500);
  });

  it('does not cap fixed/aftermath or detonation damage and keeps their totals separate', () => {
    const rimuru = engine('rimuru', { damageLimit: 35 }).getDamage(Heroes.rimuru.skills.s3);
    expect(rimuru.breakdown!.direct.crit).toBe(3500);
    expect(rimuru.breakdown!.other.crit).toBe(5000);
    expect(rimuru.crit).toBe(8500);
    const plain = engine('tactical_archetype_coli', { targetBombDetonate: 2 }).getDamage(Heroes.tactical_archetype_coli.skills.s3);
    const limited = engine('tactical_archetype_coli', { targetBombDetonate: 2, damageLimit: 35 }).getDamage(Heroes.tactical_archetype_coli.skills.s3);
    expect(limited.breakdown!.detonate).toEqual(plain.breakdown!.detonate);
    expect(limited.breakdown!.detonate.normal).toBeGreaterThan(3500);
  });

  it('takes the defender HP and cap even when the attacker has separate target-scaling inputs', () => {
    const values = mergeCalculatorValues({ ...base, targetMaxHP: 99999, damageLimit: 99 },
      { targetMaxHP: 10000, targetDefense: 1000, damageLimit: 35, targetDivinityStack: 4 }, false);
    const calc = new DamageEngine('abigail', 'noProc', values);
    expect(calc.getDamage(Heroes.abigail.skills.s1).crit).toBe(6300);
  });

  it('artifact quick filtering uses capped direct damage plus uncapped additional damage', () => {
    const result = compareArtifact({ heroId: 'abigail', defenderId: 'abigail', artifacts: [],
      attacker: base, defender: { targetMaxHP: 10000, targetDefense: 1000, damageLimit: 35 } }, 'uberius_tooth');
    const row = result.rows[0];
    expect(row.breakdown!.direct.crit).toBe(3500);
    expect(row.crit).toBe(3500 + row.breakdown!.other.crit!);
    expect(row.crit).toBeGreaterThan(3500);
  });
});
