import { AbilityKey } from './ability.model';

export type EffectSource = 'builtin' | 'custom';

export interface EffectModifiers {
  readonly acBonus?: number;
  readonly attackBonusFormula?: string; // e.g. '1d4', '-1d4', '+1'
  readonly saveBonusFormula?: string; // e.g. '1d4', '-1d4'
  readonly skillBonusFormula?: string; // e.g. '1d4'
  readonly abilityBonuses?: Partial<Record<AbilityKey, number>>;
}

export interface EffectDefinition {
  readonly id: string;
  readonly name: string;
  readonly source: EffectSource;
  readonly isCustom: boolean;
  readonly overridesId?: string;
  readonly modifiers: EffectModifiers;
}

export interface ActiveEffectInstance {
  readonly instanceId: string;
  readonly effectId: string;
  readonly snapshot: EffectDefinition;
}
