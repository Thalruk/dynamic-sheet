export interface Character {
  id: string;
  name: string;
  level: number;
  hitDice: number;
  hitPoints: HitPoints;
  armorClass: number;
  stats: CharacterStats;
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
