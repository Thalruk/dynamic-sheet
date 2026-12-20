import { AbilityKey } from '../models/ability.model';
import { ActiveEffectInstance } from '../models/effect.model';

export interface EffectFormulaEntry {
  readonly sourceName: string;
  readonly formula: string;
  readonly tone: 'positive' | 'negative' | 'neutral';
}

export interface AggregatedFormulaBucket {
  readonly flatBonus: number;
  readonly diceFormulas: readonly EffectFormulaEntry[];
  readonly entries: readonly EffectFormulaEntry[];
}

export interface AbilityBonusBreakdownEntry {
  readonly label: string;
  readonly value: number;
}

export interface AggregatedEffects {
  readonly acBonus: number;
  readonly acBreakdown: readonly { label: string; value: number }[];
  readonly abilityBonuses: Partial<Record<AbilityKey, number>>;
  readonly abilityBonusBreakdowns: Partial<
    Record<AbilityKey, readonly AbilityBonusBreakdownEntry[]>
  >;
  readonly attack: AggregatedFormulaBucket;
  readonly save: AggregatedFormulaBucket;
  readonly skill: AggregatedFormulaBucket;
}

const FLAT_NUMBER_REGEX = /^[+-]?\d+$/;
const DICE_FORMULA_REGEX = /^[+-]?\d+d\d+(?:[+-]\d+)?$/i;

export function parseFormulaToken(formula: string): {
  flatValue: number | null;
  normalizedToken: string;
  tone: 'positive' | 'negative' | 'neutral';
} {
  const trimmed = formula.trim();
  if (!trimmed) {
    return { flatValue: null, normalizedToken: '', tone: 'neutral' };
  }

  if (FLAT_NUMBER_REGEX.test(trimmed)) {
    const parsed = Number(trimmed);
    const tone = parsed > 0 ? 'positive' : parsed < 0 ? 'negative' : 'neutral';
    const normalizedToken = parsed >= 0 ? `+${parsed}` : `${parsed}`;
    return { flatValue: parsed, normalizedToken, tone };
  }

  if (!DICE_FORMULA_REGEX.test(trimmed)) {
    return { flatValue: null, normalizedToken: '', tone: 'neutral' };
  }

  const startsWithSign = trimmed.startsWith('+') || trimmed.startsWith('-');
  const normalizedToken = startsWithSign ? trimmed : `+${trimmed}`;
  const tone = trimmed.startsWith('-') ? 'negative' : 'positive';

  return { flatValue: null, normalizedToken, tone };
}

export function formatSignedFlat(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function buildCombinedRollExpression(
  baseFlatBonus: number,
  bucket: AggregatedFormulaBucket,
): string {
  const totalFlat = baseFlatBonus + bucket.flatBonus;
  const flatPart =
    totalFlat === 0 ? '' : totalFlat > 0 ? ` + ${totalFlat}` : ` - ${Math.abs(totalFlat)}`;

  const diceParts = bucket.diceFormulas
    .map((item) => {
      const token = item.formula.trim();
      if (token.startsWith('-')) {
        return ` - ${token.slice(1).trim()}`;
      }
      const clean = token.startsWith('+') ? token.slice(1).trim() : token;
      return ` + ${clean}`;
    })
    .join('');

  return `1d20${flatPart}${diceParts}`;
}

function buildBucket(
  rawEntries: readonly { sourceName: string; formula: string }[],
): AggregatedFormulaBucket {
  let flatBonus = 0;
  const diceFormulas: EffectFormulaEntry[] = [];
  const entries: EffectFormulaEntry[] = [];

  for (const raw of rawEntries) {
    const parsed = parseFormulaToken(raw.formula);
    if (!parsed.normalizedToken) {
      continue;
    }

    const entry: EffectFormulaEntry = {
      sourceName: raw.sourceName,
      formula: parsed.normalizedToken,
      tone: parsed.tone,
    };

    entries.push(entry);

    if (parsed.flatValue !== null) {
      flatBonus += parsed.flatValue;
    } else {
      diceFormulas.push(entry);
    }
  }

  return { flatBonus, diceFormulas, entries };
}

export function aggregateActiveEffects(
  activeEffects: readonly ActiveEffectInstance[] | undefined,
): AggregatedEffects {
  const items = activeEffects ?? [];

  let acBonus = 0;
  const acBreakdown: { label: string; value: number }[] = [];
  const abilityBonuses: Partial<Record<AbilityKey, number>> = {};
  const abilityBonusBreakdowns: Partial<Record<AbilityKey, AbilityBonusBreakdownEntry[]>> = {};
  const rawAttack: { sourceName: string; formula: string }[] = [];
  const rawSave: { sourceName: string; formula: string }[] = [];
  const rawSkill: { sourceName: string; formula: string }[] = [];

  for (const instance of items) {
    const effect = instance.snapshot;
    const modifiers = effect.modifiers;

    if (
      typeof modifiers.acBonus === 'number' &&
      Number.isFinite(modifiers.acBonus) &&
      modifiers.acBonus !== 0
    ) {
      const value = Math.trunc(modifiers.acBonus);
      acBonus += value;
      acBreakdown.push({ label: effect.name, value });
    }

    if (modifiers.abilityBonuses) {
      for (const [key, rawVal] of Object.entries(modifiers.abilityBonuses)) {
        if (typeof rawVal !== 'number' || !Number.isFinite(rawVal)) {
          continue;
        }
        const value = Math.trunc(rawVal);
        if (value === 0) {
          continue;
        }
        const abilityKey = key as AbilityKey;
        abilityBonuses[abilityKey] = (abilityBonuses[abilityKey] ?? 0) + value;
        const list = abilityBonusBreakdowns[abilityKey] ?? [];
        list.push({ label: effect.name, value });
        abilityBonusBreakdowns[abilityKey] = list;
      }
    }

    if (modifiers.attackBonusFormula?.trim()) {
      rawAttack.push({ sourceName: effect.name, formula: modifiers.attackBonusFormula });
    }
    if (modifiers.saveBonusFormula?.trim()) {
      rawSave.push({ sourceName: effect.name, formula: modifiers.saveBonusFormula });
    }
    if (modifiers.skillBonusFormula?.trim()) {
      rawSkill.push({ sourceName: effect.name, formula: modifiers.skillBonusFormula });
    }
  }

  return {
    acBonus,
    acBreakdown,
    abilityBonuses,
    abilityBonusBreakdowns,
    attack: buildBucket(rawAttack),
    save: buildBucket(rawSave),
    skill: buildBucket(rawSkill),
  };
}
