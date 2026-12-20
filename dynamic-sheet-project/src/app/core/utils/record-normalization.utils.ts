import { AbilityKey } from '../models/ability.model';
import { EffectModifiers } from '../models/effect.model';

const VALID_ABILITY_KEYS = new Set<string>(Object.values(AbilityKey));

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function normalizeFiniteInt(value: unknown, fallback: number, min?: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) {
    return fallback;
  }

  const intVal = Math.trunc(num);
  return min !== undefined ? Math.max(min, intVal) : intVal;
}

export function normalizeIntIfPresent(value: unknown, min?: number): number | undefined {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return undefined;
    }
    const intVal = Math.trunc(value);
    return min !== undefined ? Math.max(min, intVal) : intVal;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      return undefined;
    }
    const intVal = Math.trunc(parsed);
    return min !== undefined ? Math.max(min, intVal) : intVal;
  }

  return undefined;
}

export function normalizeOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeNullableString(value: unknown): string | null {
  return normalizeOptionalString(value) ?? null;
}

function normalizeAbilityBonuses(raw: unknown): Partial<Record<AbilityKey, number>> | undefined {
  if (!isRecord(raw)) {
    return undefined;
  }

  const result: Partial<Record<AbilityKey, number>> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (!VALID_ABILITY_KEYS.has(key)) {
      continue;
    }

    const parsed = normalizeIntIfPresent(value);
    if (parsed !== undefined && parsed !== 0) {
      result[key as AbilityKey] = parsed;
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

export function normalizeEffectModifiers(raw: unknown): EffectModifiers {
  const record = isRecord(raw) ? raw : {};
  const acBonus = normalizeIntIfPresent(record['acBonus']);
  const attackBonusFormula = normalizeOptionalString(record['attackBonusFormula']);
  const saveBonusFormula = normalizeOptionalString(record['saveBonusFormula']);
  const skillBonusFormula = normalizeOptionalString(record['skillBonusFormula']);
  const abilityBonuses = normalizeAbilityBonuses(record['abilityBonuses']);

  return {
    ...(acBonus !== undefined && acBonus !== 0 ? { acBonus } : {}),
    ...(attackBonusFormula ? { attackBonusFormula } : {}),
    ...(saveBonusFormula ? { saveBonusFormula } : {}),
    ...(skillBonusFormula ? { skillBonusFormula } : {}),
    ...(abilityBonuses ? { abilityBonuses } : {}),
  };
}
