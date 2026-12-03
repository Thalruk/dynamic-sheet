import { AbilityKey } from '../models/ability.model';
import { CharacterStats } from '../models/character.model';

export type BreakdownKind = 'base' | 'bonus' | 'penalty';
export type AbilityModifiersMap = Record<AbilityKey, number>;

export interface BreakdownEntry {
  label: string;
  value: number;
  kind?: BreakdownKind;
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

export function computeAbilityModifiers(stats: CharacterStats): AbilityModifiersMap {
  return {
    [AbilityKey.Strength]: getAbilityModifier(stats[AbilityKey.Strength]),
    [AbilityKey.Dexterity]: getAbilityModifier(stats[AbilityKey.Dexterity]),
    [AbilityKey.Constitution]: getAbilityModifier(stats[AbilityKey.Constitution]),
    [AbilityKey.Intelligence]: getAbilityModifier(stats[AbilityKey.Intelligence]),
    [AbilityKey.Wisdom]: getAbilityModifier(stats[AbilityKey.Wisdom]),
    [AbilityKey.Charisma]: getAbilityModifier(stats[AbilityKey.Charisma]),
  };
}

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function formatD20Roll(modifier: number): string {
  if (modifier === 0) {
    return '1d20';
  }

  return modifier > 0 ? `1d20 + ${modifier}` : `1d20 - ${Math.abs(modifier)}`;
}

function sumBreakdown(entries: ReadonlyArray<BreakdownEntry>): number {
  return entries.reduce((sum, entry) => sum + entry.value, 0);
}

export function buildAbilityScoreCalculation(
  baseScore: number,
  extraEntries: ReadonlyArray<BreakdownEntry> = [],
): CalculatedScore {
  const breakdown: BreakdownEntry[] = [
    { label: 'Base Score', value: baseScore, kind: 'base' },
    ...extraEntries,
  ];

  const total = sumBreakdown(breakdown);

  return {
    total,
    bonusDelta: total - baseScore,
    breakdown,
  };
}

export function buildSavingThrowRoll(
  abilityLabel: string,
  abilityModifier: number,
  extraEntries: ReadonlyArray<BreakdownEntry> = [],
): CalculatedRoll {
  const breakdown: BreakdownEntry[] = [
    { label: abilityLabel, value: abilityModifier, kind: 'base' },
    ...extraEntries,
  ];

  const total = sumBreakdown(breakdown);
  const bonusDelta = sumBreakdown(extraEntries);

  return {
    total,
    bonusDelta,
    rollExpression: formatD20Roll(total),
    breakdown,
  };
}
