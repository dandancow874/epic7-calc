import { describe, expect, it } from 'vitest';
import { DamageEngine } from '../../calc/damageEngine';
import { FormDefaults } from '../../app/models/forms';
import { HitType } from '../../app/models/skill';
import { Heroes } from '../../assets/data/heroes';

const values = { attack: 2000, casterMaxHP: 20000, critDamage: 300, targetDefense: 1500, molagoras1: 5, molagoras3: 5 };
const engine = (extra: Record<string, unknown>) => new DamageEngine('fenne', 'noProc', { ...values, ...extra });

describe('Fenne injury percentage', () => {
  it.each([0, 15, 25, 50])('uses %s percent for passive Attack and both injury-scaling attacks', percent => {
    const calc = engine({ casterInjuryPercent: percent });
    const injury = values.casterMaxHP * percent / 100;
    const attack = values.attack * (1 + percent * .03);
    const crit = (raw: number, enhancement = 1) => Math.round(raw * 1.871 * enhancement * 3 / 6);
    expect(calc.form.casterInjury).toBe(injury);
    expect(calc.currentHero.getAttack(calc.currentArtifact, calc.form, 0, Heroes.fenne.skills.s1, false, HitType.crit)).toBeCloseTo(attack);
    expect(calc.getDamage(Heroes.fenne.skills.s1).crit).toBe(crit(attack * 1.5, 1.3));
    expect(calc.getDamage(Heroes.fenne.skills.s1_bis).crit).toBe(crit(attack * .7 + injury));
    expect(calc.getDamage(Heroes.fenne.skills.s3).crit).toBe(crit(attack * 2 + injury * 1.5, 1.3));
  });

  it('reads old absolute injury settings and lets an explicit new percentage, including zero, take precedence', () => {
    const old = engine({ casterInjury: 5000 });
    expect(old.form.casterInjuryPercent).toBe(25);
    expect(old.updateDamages()).toEqual(engine({ casterInjuryPercent: 25 }).updateDamages());
    expect(engine({ casterInjury: 5000, casterInjuryPercent: 0 }).form.casterInjury).toBe(0);
  });

  it('caps injury at 50 percent for new input and old invalid absolute amounts', () => {
    expect(FormDefaults.casterInjuryPercent).toMatchObject({ min: 0, max: 50 });
    expect(Heroes.fenne.heroSpecific).toContain('casterInjuryPercent');
    expect(Heroes.fenne.heroSpecific).not.toContain('casterInjury');
    expect(engine({ casterInjuryPercent: 80 }).updateDamages()).toEqual(engine({ casterInjuryPercent: 50 }).updateDamages());
    expect(engine({ casterInjury: 30000 }).form.casterInjury).toBe(10000);
    expect(engine({ casterInjuryPercent: -10 }).form.casterInjury).toBe(0);
  });

  it('uses pre-injury battle max HP once, including HP buffs, without changing the selected percentage', () => {
    const calc = engine({ casterInjuryPercent: 50, casterMaxHPIncrease: 20 });
    expect(calc.form.casterInjury).toBe(12000);
    expect(calc.form.casterInjuryPercent).toBe(50);
    const old = engine({ casterInjury: 6000, casterMaxHPIncrease: 20 });
    expect(old.form.casterInjuryPercent).toBe(25);
    expect(old.form.casterInjury).toBe(6000);
    expect(engine({ casterInjuryPercent: 12.5 }).form.casterInjury).toBe(2500);
  });
});
