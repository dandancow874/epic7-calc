/** Legacy profiles store an absolute injury amount; new input is a percentage. */
export function fenneInjuryPercent(values: { casterInjuryPercent?: unknown; casterInjury?: unknown }, maxHP: number) {
  const percent = values.casterInjuryPercent == null
    ? Number(values.casterInjury || 0) / Math.max(1, maxHP) * 100
    : Number(values.casterInjuryPercent);
  return Math.min(50, Math.max(0, Number.isFinite(percent) ? percent : 0));
}
