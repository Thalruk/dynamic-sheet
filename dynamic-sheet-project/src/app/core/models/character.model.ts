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
