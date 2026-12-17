import { Heroes } from '../../assets/data/heroes';

// The opening difference stays flat when panel Defense is buffed or broken.
export function openingDefenseBonus(attack: number, defense: number) {
  return Math.max(0, attack - defense);
}

/** Mei Lin's supported builds use equipment-panel Attack as the Defense reference. */
export function openingAttackDefense(heroId: string, attack: number, defense: number) {
  if (!Heroes[heroId]?.equalizesAttackDefense) return { attack, defense };
  return { attack, defense: attack };
}
