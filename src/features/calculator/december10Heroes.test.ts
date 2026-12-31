import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { isElementAdvantage, isElementDisadvantage } from '../../library/elementRelations';
import { advantageousElement, artifactAliases, heroSearchNames, skillIcon } from '../../data/catalog';
import { HeroElement } from '../../app/models/hero';
import { HitType } from '../../app/models/skill';
import { DamageEngine } from '../../calc/damageEngine';
import { Heroes } from '../../assets/data/heroes';
import { Artifacts } from '../../assets/data/artifacts';
import { newestFirst } from '../../library/libraryOrder';
import { mergeCalculatorValues } from './mergeCalculatorValues';
import { applyBuildToCalculator } from '../build-presets/calculatorBuildBridge';
import type { BuildPreset } from '../build-presets/types';
import type { LibraryHero, LibraryArtifact } from '../../library/types';

const generated = async <T>(file: string) => JSON.parse(await readFile(new URL(`../../../public/library/${file}.json`, import.meta.url), 'utf8')) as T;
const values = { attack: 1500, casterDefense: 2500, critDamage: 250, targetDefense: 2000, molagoras1: 8, molagoras3: 5 };

describe('December 10 heroes and Aether', () => {
  it('checks all 36 elemental pairs and keeps mutual light/dark advantage without disadvantage', () => {
    const expected: Record<string, string[]> = {
      fire: ['earth', 'aether'], earth: ['ice', 'aether'], ice: ['fire', 'aether'],
      light: ['dark'], dark: ['light'], aether: ['light', 'dark'],
    };
    for (const a of Object.values(HeroElement)) for (const d of Object.values(HeroElement)) {
      expect(advantageousElement(a, d), `${a} > ${d}`).toBe(expected[a].includes(d));
      expect(isElementAdvantage(a === 'earth' ? 'wind' : a, d)).toBe(expected[a].includes(d));
      const mutualMoonlight = (a === 'light' && d === 'dark') || (a === 'dark' && d === 'light');
      expect(isElementDisadvantage(a, d)).toBe(!mutualMoonlight && expected[d].includes(a));
    }
  });

  it('splits Psyche S1: 0.6 Attack + 80% Defense, pow 1, and independent 150% Defense aftermath even on miss', () => {
    const row = new DamageEngine('psyche', 'noProc', values).getDamage(Heroes.psyche.skills.s1);
    expect(row.breakdown!.direct.normal).toBe(Math.round((1500 * .6 + 2500 * .8) * 1.871 * 1.4 / (1 + 2000 / 300)));
    const extra = Math.round(2500 * 1.5 * 1.871 / (1 + 2000 * .3 / 300));
    for (const hit of ['crit', 'crush', 'normal', 'miss'] as const) expect(row.breakdown!.other[hit]).toBe(extra);
    const unenhanced = new DamageEngine('psyche', 'noProc', { ...values, molagoras1: 0 }).getDamage(Heroes.psyche.skills.s1);
    expect(unenhanced.breakdown!.other).toEqual(row.breakdown!.other);
  });

  it('uses 350% crit damage for Transcendent attacks and 70% penetration for Transcendent S2', () => {
    const calc = new DamageEngine('psyche', 'noProc', { ...values, critDamage: 150 });
    const s1 = calc.getDamage(Heroes.psyche.skills.s1_transcendent);
    const s2 = calc.getDamage(Heroes.psyche.skills.s2_transcendent);
    expect(s1.crit).toBe(Math.round((1500 * 1.2 + 2500 * 1.3) * 1.871 * 1.4 * 3.5 / (1 + 2000 / 300)));
    expect(s2.crit).toBe(Math.round((1500 * 1.5 + 2500 * 1.85) * 1.871 * 3.5 / (1 + 2000 * .3 / 300)));
    expect(s2.normal).toBeNull();
    expect(s2.breakdown).toBeUndefined();
    expect(new DamageEngine('psyche', 'noProc', { ...values, critDamage: 350 }).getDamage(Heroes.psyche.skills.s2_transcendent).crit).toBe(s2.crit);
    expect(calc.updateDamages().map(row => row.skill)).toEqual(['s1', 'psycheTranscendentS1', 'psycheTranscendentS2']);
  });

  it('uses Nil 100% penetration, noncritical attacks and the same S1 soulburn coefficient with AoE scope', () => {
    const calc = new DamageEngine('nil', 'noProc', { ...values, molagoras1: 5, attackUp: true, nilPassiveStack: 4, nilPassiveEnhance: 0 });
    const s1 = calc.getDamage(Heroes.nil.skills.s1);
    const s3 = calc.getDamage(Heroes.nil.skills.s3);
    expect(s1.normal).toBe(Math.round((1500 * 1.5 + 1000) * .65 * 1.871 * 1.3));
    expect(s3.normal).toBe(Math.round((1500 * 1.5 + 1000) * 1.871 * 1.3));
    expect(s1.crit).toBeNull(); expect(s3.crush).toBeNull();
    const highDefense = new DamageEngine('nil', 'noProc', { ...values, molagoras1: 5, targetDefense: 5000 });
    expect(highDefense.getDamage(Heroes.nil.skills.s1).normal).toBe(new DamageEngine('nil', 'noProc', { ...values, molagoras1: 5 }).getDamage(Heroes.nil.skills.s1).normal);
    expect(Heroes.nil.skills.s1.isSingle(calc.form, false)).toBe(true);
    expect(Heroes.nil.skills.s1.isAOE(calc.form, true)).toBe(true);
    expect(calc.getDamage(Heroes.nil.skills.s1, true).normal).toBe(s1.normal);
  });

  it.each([[0, 250], [1, 260], [2, 270], [3, 290], [4, 310], [5, 350]])('uses Nil S2 enhancement +%s for %s flat attack per stack', (level, gain) => {
    const calc = new DamageEngine('nil', 'noProc', { ...values, nilPassiveEnhance: level, nilPassiveStack: 25, attackUp: true, casterPoisonMistStack: 4 });
    const attack = calc.currentHero.getAttack(calc.currentArtifact, calc.form, calc.getGlobalAttackMult(), Heroes.nil.skills.s1, false, HitType.normal);
    expect(attack).toBe(1500 * 1.5 + gain * 20);
  });

  it('applies 10% attack reduction per Poison Mist stack, caps at four, and excludes Nil herself', () => {
    for (const stack of [0, 1, 2, 3, 4, 9]) {
      const calc = new DamageEngine('abigail', 'noProc', { ...values, casterPoisonMistStack: stack });
      expect(calc.getGlobalAttackMult()).toBeCloseTo(-Math.min(4, stack) * .1);
      const target = new DamageEngine('abigail', 'noProc', { ...values, targetAttack: 2000, targetPoisonMistStack: stack });
      expect(target.form.targetFinalAttack()).toBeCloseTo(2000 * (1 - Math.min(4, stack) * .1));
    }
    expect(mergeCalculatorValues({ targetPoisonMistStack: 3 }, { targetPoisonMistStack: 4 }, true, 'nil').targetPoisonMistStack).toBe(0);
    expect(mergeCalculatorValues({ targetPoisonMistStack: 3 }, { targetPoisonMistStack: 4 }, true, 'krau').targetPoisonMistStack).toBe(4);
    const depleted = new DamageEngine('abigail', 'noProc', { ...values, casterPoisonMistStack: 4, decreasedAttack: true, casterEnergyDepletion: true });
    expect(depleted.currentHero.getAttack(depleted.currentArtifact, depleted.form, depleted.getGlobalAttackMult(), Heroes.abigail.skills.s1, false, HitType.normal)).toBe(0);
  });

  it('adds names, icons, an inert damage artifact and both three-option exclusive equipments', async () => {
    expect(heroSearchNames('psyche')).toContain('赛姬'); expect(heroSearchNames('nil')).toContain('毒奶');
    expect(artifactAliases('dreamless_sleep')).toContain('无梦之痕');
    expect(skillIcon('psyche', 'psycheTranscendentS2')).toBe('/assets/skills/sk_c2188_2.png');
    expect(Artifacts.dreamless_sleep.exclusive).toBe('soul_weaver');
    expect(new DamageEngine('nil', 'dreamless_sleep', values).getDamage(Heroes.nil.skills.s3)).toEqual(new DamageEngine('nil', 'noProc', values).getDamage(Heroes.nil.skills.s3));
    const heroes = await generated<LibraryHero[]>('heroes');
    expect(newestFirst(heroes).filter(h => ['nil', 'psyche'].includes(h.code)).map(h => h.code)).toEqual(['nil', 'psyche']);
    expect(heroes.find(h => h.code === 'psyche')).toMatchObject({ attribute: 'aether', baseStats: { atk: 794, hp: 7332, def: 767, spd: 95 } });
    for (const code of ['ruiza', 'holiday-yufine']) {
      const ee = heroes.find(h => h.code === code)!.exclusives[0];
      expect(ee.mainStat).toEqual({ type: 'speed', min: 6, max: 10 });
      expect(ee.skillOptions).toHaveLength(3);
    }
    const artifacts = await generated<LibraryArtifact[]>('artifacts');
    expect(artifacts.find(a => a.code === 'dreamless-sleep')).toMatchObject({ code: 'dreamless-sleep', name: '无梦之眠', stats: { atk: 117, hp: 988 } });
  });

  it('applies the supplied Psyche panel once, with Immunity + Health + Health and Elbris', async () => {
    const presets = await generated<BuildPreset[]>('presets');
    const heroes = await generated<LibraryHero[]>('heroes');
    const artifacts = await generated<LibraryArtifact[]>('artifacts');
    const preset = presets.find(p => p.heroCode === 'psyche')!;
    expect(preset.sets).toEqual(['set_immune', 'set_max_hp', 'set_max_hp']);
    expect(preset.artifactCode).toBe('elbris-ritual-sword');
    expect(preset.targetStats).toEqual({ atk: 1514, def: 2167, hp: 34049, spd: 131, chc: 15, chd: 150, eff: 0, efr: 115, gs: 395 });
    const catalog = { heroes, artifacts, community: presets };
    expect(applyBuildToCalculator('attacker', preset, catalog, {}).values).toMatchObject({ attack: 1514, casterDefense: 2167, casterMaxHP: 34049, casterSpeed: 131, critDamage: 150 });
    expect(applyBuildToCalculator('defender', preset, catalog, {}).values).toMatchObject({ targetAttack: 1514, targetDefense: 2167, targetMaxHP: 34049, targetSpeed: 131, defenderArtifactCode: 'elbris-ritual-sword' });
  });
});
