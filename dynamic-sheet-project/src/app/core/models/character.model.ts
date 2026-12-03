export type AbilityKey = keyof CharacterStats;

export interface Character {
  id: string;
  name: string;
  level: number;
  hitDice: number;
  hitPoints: HitPoints;
  armorClass: number;
  stats: CharacterStats;
  weaponSets?: CharacterWeaponSets;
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

export interface CharacterStats {
  strength: number;
  dexterity: number;
  constitution: number;
  wisdom: number;
  intelligence: number;
  charisma: number;
}

export const ABILITY_FIELDS: ReadonlyArray<{ key: AbilityKey; label: string }> = [
  { key: 'strength', label: 'Strength' },
  { key: 'dexterity', label: 'Dexterity' },
  { key: 'constitution', label: 'Constitution' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'wisdom', label: 'Wisdom' },
  { key: 'charisma', label: 'Charisma' },
];

export function createDefaultStats(baseValue = 10): CharacterStats {
  return {
    strength: baseValue,
    dexterity: baseValue,
    constitution: baseValue,
    intelligence: baseValue,
    wisdom: baseValue,
    charisma: baseValue,
  };
}

export function createEmptyWeaponSets(): CharacterWeaponSets {
  return {
    set1: { leftHandWeaponId: null, rightHandWeaponId: null },
    set2: { leftHandWeaponId: null, rightHandWeaponId: null },
  };
}
