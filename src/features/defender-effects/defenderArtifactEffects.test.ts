import { describe, expect, it } from 'vitest';
import type { LibraryArtifact } from '../../library/types';
import { resolveDefenderArtifactEffects } from './defenderArtifactEffects';
import { DamageEngine } from '../../calc/damageEngine';
import { Heroes } from '../../assets/data/heroes';

function artifact(skillDescription: string): LibraryArtifact {
  return {
    code: 'fixture', name: '测试神器', nameEn: 'Fixture', nameZht: null, description: '', skillDescription,
    rarity: 5, role: 'common', limited: false, stats: { atk: 0, hp: 0, def: 0 }, image: null, artwork: null, publishDate: null,
  };
}

describe('defender artifact effects', () => {
  it('reads max-level HP, defense, reduction and transfer effects', () => {
    expect(resolveDefenderArtifactEffects(artifact([
      '最大生命值提升5.0(10.0)%。',
      '防御力提升5(10)%。',
      '受到攻击时，获得15(30)%的伤害降低效果。',
      '对我军人员所受伤害的10(20)%进行伤害分配。',
      '获得相当于自身最大生命值15(30)%的防护罩。',
    ].join('\n')), 30)).toEqual({ hpIncrease: 10, defenseIncrease: 10, damageReduction: 30, damageTransfer: 20, barrierPercent: 30 });
  });

  it('interpolates artifact values every three levels', () => {
    expect(resolveDefenderArtifactEffects(artifact('最大生命值提升5.0(10.0)%。'), 15).hpIncrease).toBe(7.5);
  });

  it('ignores transfer-only reduction and unknown text', () => {
    expect(resolveDefenderArtifactEffects(artifact('因伤害分配而代替承受的伤害降低25.0(50.0)%。'))).toEqual({
      hpIncrease: 0, defenseIncrease: 0, damageReduction: 0, damageTransfer: 0, barrierPercent: 0,
    });
    expect(resolveDefenderArtifactEffects(null)).toEqual({ hpIncrease: 0, defenseIncrease: 0, damageReduction: 0, damageTransfer: 0, barrierPercent: 0 });
  });

  it('reads Bastion of Perlutia max-HP barrier at the selected level', () => {
    const effect = resolveDefenderArtifactEffects(artifact('战斗开始时，在2回合内获得相当于自身最大生命值15.0(30.0)%的防护罩。'), 30);
    expect(effect.barrierPercent).toBe(30);
  });

  it('uses the same Noble Oath thresholds and level scaling on both sides', () => {
    const oath = { ...artifact('生命值比例越低，防御力、效果抗性越提升。最多可提升至50(100)%。'), code: 'noble-oath' };
    for (const level of [0, 15, 30]) {
      for (const percent of [100, 75, 74, 50, 49, 25, 24, 1]) {
        const effects = resolveDefenderArtifactEffects(oath, level, percent);
        const caster = new DamageEngine('psyche', 'noble_oath', { casterDefense: 3000, casterCurrentHPPercent: percent, artifactLevel: level });
        const target = new DamageEngine('ras', 'noProc', { targetDefense: 3000, targetDefenseIncrease: effects.defenseIncrease });
        expect(Math.abs(target.target.getDefense(target.form, 1) - caster.form.casterFinalDefense(caster.currentArtifact))).toBeLessThan(1.01);
      }
    }
    expect(resolveDefenderArtifactEffects(oath, 30, 40).defenseIncrease).toBeCloseTo(200 / 3);
    expect(resolveDefenderArtifactEffects(oath, 15, 40).defenseIncrease).toBe(50);
    expect(resolveDefenderArtifactEffects(oath, 30).defenseIncrease).toBe(0);
  });

  it('changes incoming damage with defender HP, stacks with Defense Up, and clears the effect on artifact removal', () => {
    const oath = { ...artifact('生命值比例越低，防御力、效果抗性越提升。最多可提升至50(100)%。'), code: 'noble-oath' };
    const damage = (hp: number, equipped = true, defenseUp = false) => {
      const effects = resolveDefenderArtifactEffects(equipped ? oath : null, 30, hp);
      const calc = new DamageEngine('ras', 'noProc', { attack: 3000, targetDefense: 1800, targetDefenseIncrease: effects.defenseIncrease, targetDefenseUp: defenseUp });
      return calc.getDamage(Heroes.ras.skills.s1).normal!;
    };
    expect(damage(40)).toBeLessThan(damage(100));
    expect(damage(20)).toBeLessThan(damage(40));
    expect(damage(40, true, true)).toBeLessThan(damage(40));
    expect(damage(20, false)).toBe(damage(100));
  });
});
