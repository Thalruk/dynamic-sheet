import { AbilityKey, AbilityModifiersMap, MartialAbilityKey } from './ability.model';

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

export interface ResolvedWeaponAbility {
  readonly ability: MartialAbilityKey;
  readonly modifier: number;
  readonly isFinesseChoice: boolean;
}

export type ArmorCategory = 'light' | 'medium' | 'heavy' | 'shield';

export interface ArmorDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: ItemCategory.Armor;
  readonly source: ItemSource.Builtin;
  readonly armorClassBase: number;
  readonly armorClassType: ArmorCategory;
  readonly dexCap: number | null; // null = no limit, 2 = max +2, 0 = no DEX
  readonly strengthRequirement?: number;
  readonly stealthDisadvantage?: boolean;
  readonly weight: number;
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
  if (!hasWeaponProperty(weapon, WeaponProperty.Finesse)) {
    return {
      ability: weapon.primaryAbility,
      modifier: modifiers[weapon.primaryAbility],
      isFinesseChoice: false,
    };
  }

  const chosenAbility: MartialAbilityKey =
    modifiers[AbilityKey.Dexterity] > modifiers[AbilityKey.Strength]
      ? AbilityKey.Dexterity
      : AbilityKey.Strength;

  return {
    ability: chosenAbility,
    modifier: modifiers[chosenAbility],
    isFinesseChoice: true,
  };
}
