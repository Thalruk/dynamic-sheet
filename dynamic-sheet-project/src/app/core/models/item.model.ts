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

export type MartialAbilityKey = AbilityKey.Strength | AbilityKey.Dexterity;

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
  readonly id: string;
  readonly name: string;
  readonly category: ItemCategory.Weapon;
  readonly source: ItemSource;
  readonly damageDice: string;
  readonly damageType: DamageType;
  readonly primaryAbility: MartialAbilityKey;
  readonly properties: readonly WeaponProperty[];
  readonly versatileDamageDice?: string;
  readonly weight?: number;
}

export type AbilityModifiersMap = Record<AbilityKey, number>;

export interface ResolvedWeaponAbility {
  readonly ability: MartialAbilityKey;
  readonly modifier: number;
  readonly isFinesseChoice: boolean;
}

export function hasWeaponProperty(
  weapon: Pick<WeaponDefinition, 'properties'>,
  property: WeaponProperty,
): boolean {
  return weapon.properties.includes(property);
}

export function resolveWeaponAbilityModifier(
  weapon: Pick<WeaponDefinition, 'primaryAbility' | 'properties'>,
  modifiers: AbilityModifiersMap,
): ResolvedWeaponAbility {
  const isFinesse = hasWeaponProperty(weapon, WeaponProperty.Finesse);

  if (!isFinesse) {
    return {
      ability: weapon.primaryAbility,
      modifier: modifiers[weapon.primaryAbility],
      isFinesseChoice: false,
    };
  }

  const strengthMod = modifiers[AbilityKey.Strength];
  const dexterityMod = modifiers[AbilityKey.Dexterity];
  const chosenAbility: MartialAbilityKey =
    dexterityMod > strengthMod ? AbilityKey.Dexterity : AbilityKey.Strength;

  return {
    ability: chosenAbility,
    modifier: modifiers[chosenAbility],
    isFinesseChoice: true,
  };
}
