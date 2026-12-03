export enum ItemCategory {
  Weapon = 'WEAPON',
  Armor = 'ARMOR',
  Gear = 'GEAR',
}

export enum ItemSource {
  Builtin = 'BUILTIN',
  Custom = 'CUSTOM',
  Imported = 'IMPORTED',
}

export enum AbilityKey {
  Strength = 'STRENGTH',
  Dexterity = 'DEXTERITY',
  Constitution = 'CONSTITUTION',
  Intelligence = 'INTELLIGENCE',
  Wisdom = 'WISDOM',
  Charisma = 'CHARISMA',
}

export enum DamageType {
  Slashing = 'SLASHING',
  Piercing = 'PIERCING',
  Bludgeoning = 'BLUDGEONING',
  Fire = 'FIRE',
  Cold = 'COLD',
  Lightning = 'LIGHTNING',
  Acid = 'ACID',
  Poison = 'POISON',
  Necrotic = 'NECROTIC',
  Radiant = 'RADIANT',
  Force = 'FORCE',
  Psychic = 'PSYCHIC',
  Thunder = 'THUNDER',
}

export enum WeaponProperty {
  Finesse = 'FINESSE',
  Light = 'LIGHT',
  Heavy = 'HEAVY',
  TwoHanded = 'TWO_HANDED',
  Versatile = 'VERSATILE',
  Reach = 'REACH',
  Thrown = 'THROWN',
  Ammunition = 'AMMUNITION',
  Loading = 'LOADING',
}

export interface WeaponDefinition {
  id: string;
  name: string;
  category: ItemCategory.Weapon;
  source: ItemSource;
  damageDice: string;
  damageType: DamageType;
  primaryAbility: AbilityKey.Strength | AbilityKey.Dexterity;
  properties: ReadonlyArray<WeaponProperty>;
  versatileDamageDice?: string;
  weight?: number;
}
export type AbilityModifiersMap = Record<AbilityKey, number>;

export interface ResolvedWeaponAbility {
  ability: AbilityKey.Strength | AbilityKey.Dexterity;
  modifier: number;
  isFinesseChoice: boolean;
}

export function resolveWeaponAbilityModifier(
  weapon: Pick<WeaponDefinition, 'primaryAbility' | 'properties'>,
  modifiers: AbilityModifiersMap,
): ResolvedWeaponAbility {
  const hasFinesse = weapon.properties.includes(WeaponProperty.Finesse);

  if (!hasFinesse) {
    return {
      ability: weapon.primaryAbility,
      modifier: modifiers[weapon.primaryAbility],
      isFinesseChoice: false,
    };
  }

  const strMod = modifiers[AbilityKey.Strength];
  const dexMod = modifiers[AbilityKey.Dexterity];

  if (dexMod > strMod) {
    return {
      ability: AbilityKey.Dexterity,
      modifier: dexMod,
      isFinesseChoice: true,
    };
  }

  return {
    ability: AbilityKey.Strength,
    modifier: strMod,
    isFinesseChoice: true,
  };
}
