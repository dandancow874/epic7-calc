// Accept both the library's wind and the calculator's earth naming.
const normalize = (element: string) => element === 'earth' ? 'wind' : element;
const advantages: Record<string, readonly string[]> = {
  fire: ['wind', 'aether'], ice: ['fire', 'aether'], wind: ['ice', 'aether'],
  light: ['dark'], dark: ['light'], aether: ['light', 'dark'],
};

export function isElementAdvantage(attacker: string, defender: string): boolean {
  return advantages[normalize(attacker)]?.includes(normalize(defender)) ?? false;
}

export function isElementDisadvantage(attacker: string, defender: string): boolean {
  const a = normalize(attacker), d = normalize(defender);
  // Light and dark mutually gain advantage without an elemental miss penalty.
  if ((a === 'light' && d === 'dark') || (a === 'dark' && d === 'light')) return false;
  return isElementAdvantage(d, a);
}
