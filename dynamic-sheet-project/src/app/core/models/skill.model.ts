import { AbilityKey } from './ability.model';

export interface SkillDefinition {
  readonly id: string;
  readonly name: string;
  readonly ability: AbilityKey;
  readonly isCustom?: boolean;
}

export interface EvaluatedSkill {
  readonly definition: SkillDefinition;
  readonly ability: AbilityKey;
  readonly abilityShortLabel: string;
  readonly abilityModifier: number;
  readonly bonus: number;
  readonly formattedBonus: string;
  readonly rollExpression: string;
}
