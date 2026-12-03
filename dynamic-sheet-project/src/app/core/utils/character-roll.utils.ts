export interface BreakdownEntry {
  label: string;
  value: number;
  kind?: 'base' | 'bonus' | 'penalty';
}

export interface CalculatedScore {
  total: number;
  bonusDelta: number;
  breakdown: BreakdownEntry[];
}

export interface CalculatedRoll {
  total: number;
  bonusDelta: number;
  rollExpression: string;
  breakdown: BreakdownEntry[];
}

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function formatD20Roll(modifier: number): string {
  if (modifier === 0) {
    return '1d20';
  }

  return modifier > 0 ? `1d20 +${modifier}` : `1d20 ${modifier}`;
}

export function buildAbilityScoreCalculation(
  baseScore: number,
  extraEntries: BreakdownEntry[] = [],
): CalculatedScore {
  const breakdown: BreakdownEntry[] = [
    { label: 'Base Score', value: baseScore, kind: 'base' },
    ...extraEntries,
  ];

  const total = breakdown.reduce((sum, entry) => sum + entry.value, 0);
  const bonusDelta = total - baseScore;

  return {
    total,
    bonusDelta,
    breakdown,
  };
}

export function buildSavingThrowRoll(
  abilityLabel: string,
  abilityModifier: number,
  extraEntries: BreakdownEntry[] = [],
): CalculatedRoll {
  const breakdown: BreakdownEntry[] = [
    { label: 'Base', value: 0, kind: 'base' },
    { label: abilityLabel, value: abilityModifier, kind: 'base' },
    ...extraEntries,
  ];

  const total = breakdown.reduce((sum, entry) => sum + entry.value, 0);
  const bonusDelta = extraEntries.reduce((sum, entry) => sum + entry.value, 0);

  return {
    total,
    bonusDelta,
    rollExpression: formatD20Roll(total),
    breakdown,
  };
}
