import { BUILTIN_ARMORS } from '../data/builtin-armors';
import { BUILTIN_WEAPONS } from '../data/builtin-weapons';
import { ArmorDefinition, WeaponDefinition } from '../models/item.model';

export const BUILTIN_WEAPON_BY_ID: ReadonlyMap<string, WeaponDefinition> = new Map(
  BUILTIN_WEAPONS.map((weapon) => [weapon.id, weapon]),
);

export const BUILTIN_ARMOR_BY_ID: ReadonlyMap<string, ArmorDefinition> = new Map(
  BUILTIN_ARMORS.map((armor) => [armor.id, armor]),
);

export function findBuiltinWeapon(id: string | null | undefined): WeaponDefinition | null {
  return id ? (BUILTIN_WEAPON_BY_ID.get(id) ?? null) : null;
}

export function findBuiltinArmor(id: string | null | undefined): ArmorDefinition | null {
  return id ? (BUILTIN_ARMOR_BY_ID.get(id) ?? null) : null;
}
