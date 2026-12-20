import { AbilityKey } from './ability.model';
import { ActiveEffectInstance } from './effect.model';
import { SkillDefinition } from './skill.model';

export type CharacterStats = Record<AbilityKey, number>;

export interface AbilityFieldDefinition {
  readonly key: AbilityKey;
  readonly label: string;
  readonly shortLabel: string;
}

export interface WeaponSetSlots {
  leftHandWeaponId: string | null;
  rightHandWeaponId: string | null;
}

export interface CharacterWeaponSets {
  set1: WeaponSetSlots;
  set2: WeaponSetSlots;
}

export interface HitPoints {
  maximum: number;
  current: number;
  temporary: number;
}

export interface Character {
  id: string;
  name: string;
  level: number;
  hitDice: number;
  hitPoints: HitPoints;
  armorClass: number;
  stats: CharacterStats;
  weaponSets?: CharacterWeaponSets;
  armorId: string | null;
  notes?: string;
  customSkills?: SkillDefinition[];
  activeEffects?: ActiveEffectInstance[];
}

export const ABILITY_FIELDS: readonly AbilityFieldDefinition[] = [
  { key: AbilityKey.Strength, label: 'Strength', shortLabel: 'STR' },
  { key: AbilityKey.Dexterity, label: 'Dexterity', shortLabel: 'DEX' },
  { key: AbilityKey.Constitution, label: 'Constitution', shortLabel: 'CON' },
  { key: AbilityKey.Intelligence, label: 'Intelligence', shortLabel: 'INT' },
  { key: AbilityKey.Wisdom, label: 'Wisdom', shortLabel: 'WIS' },
  { key: AbilityKey.Charisma, label: 'Charisma', shortLabel: 'CHA' },
];

export const ABILITY_SHORT_LABEL_BY_KEY: ReadonlyMap<AbilityKey, string> = new Map(
  ABILITY_FIELDS.map((field) => [field.key, field.shortLabel]),
);

export function getAbilityShortLabel(key: AbilityKey | string): string {
  return ABILITY_SHORT_LABEL_BY_KEY.get(key as AbilityKey) ?? String(key);
}

export function createDefaultStats(baseValue = 10): CharacterStats {
  return {
    [AbilityKey.Strength]: baseValue,
    [AbilityKey.Dexterity]: baseValue,
    [AbilityKey.Constitution]: baseValue,
    [AbilityKey.Intelligence]: baseValue,
    [AbilityKey.Wisdom]: baseValue,
    [AbilityKey.Charisma]: baseValue,
  };
}

export function createEmptyWeaponSets(): CharacterWeaponSets {
  return {
    set1: { leftHandWeaponId: null, rightHandWeaponId: null },
    set2: { leftHandWeaponId: null, rightHandWeaponId: null },
  };
}
