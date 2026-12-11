/** Direct attacks are capped before sharing and barrier absorption; aftermath is separate. */
export function limitDirectDamage(damage: number, limit: { maxHP: number; percent: number; transfer: number }) {
  if (limit.percent <= 0 || limit.transfer <= 0) return damage;
  const cap = limit.maxHP * Math.min(100, limit.percent) / 100;
  return Math.min(damage / limit.transfer, cap) * limit.transfer;
}
