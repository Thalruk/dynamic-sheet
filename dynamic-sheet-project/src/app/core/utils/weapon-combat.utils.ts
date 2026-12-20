import { AbilityKey, AbilityModifiersMap, MartialAbilityKey } from '../models/ability.model';
import {
  CharacterWeaponSets,
  createEmptyWeaponSets,
  WeaponSetSlots,
} from '../models/character.model';
import {
  hasWeaponProperty,
  resolveWeaponAbilityModifier,
  WeaponDefinition,
  WeaponProperty,
} from '../models/item.model';
import { WeaponSetNumber } from '../services/character.service';
import { formatD20Roll, formatSigned } from './character-roll.utils';

export type WeaponGripMode = 'one-handed' | 'two-handed' | 'versatile-two-handed' | 'unarmed';

export interface EvaluatedWeaponAttack {
  weapon: WeaponDefinition | null;
  isUnarmed: boolean;
  gripMode: WeaponGripMode;
  attackAbility: MartialAbilityKey;
  attackAbilityModifier: number;
  damageAbility: MartialAbilityKey;
  damageAbilityModifier: number;
  isFinesseChoice: boolean;
  attackBonusFormatted: string;
  attackRollExpression: string;
  damageDice: string;
  damageExpression: string;
  damageSummary: string;
}

export interface EvaluatedWeaponSet {
  setNumber: WeaponSetNumber;
  attacks: EvaluatedWeaponAttack[];
}

export interface EvaluateWeaponSetOptions {
  readonly includeUnarmedWhenEmpty?: boolean;
  readonly preferVersatileTwoHanded?: boolean;
}

export function isTwoHandedWeapon(weapon: WeaponDefinition | null | undefined): boolean {
  return Boolean(weapon && hasWeaponProperty(weapon, WeaponProperty.TwoHanded));
}

export function isVersatileWeapon(weapon: WeaponDefinition | null | undefined): boolean {
  return Boolean(weapon && hasWeaponProperty(weapon, WeaponProperty.Versatile));
}

export function isFinesseWeapon(weapon: WeaponDefinition | null | undefined): boolean {
  return Boolean(weapon && hasWeaponProperty(weapon, WeaponProperty.Finesse));
}

export function computeUnarmedDamageValue(strModifier: number): number {
  return Math.max(0, 1 + strModifier);
}

export function formatDiceWithModifier(dice: string, modifier: number): string {
  const cleanDice = dice.trim();
  if (!cleanDice) {
    return `${computeUnarmedDamageValue(modifier)}`;
  }

  if (modifier === 0) {
    return cleanDice;
  }

  return modifier > 0 ? `${cleanDice} + ${modifier}` : `${cleanDice} - ${Math.abs(modifier)}`;
}

export function formatSignedValue(value: number): string {
  return formatSigned(value);
}

export function resolveWeaponDamageDice(
  weapon: WeaponDefinition,
  preferVersatileTwoHanded = false,
): { dice: string; gripMode: WeaponGripMode } {
  if (isTwoHandedWeapon(weapon)) {
    return {
      dice: weapon.damageDice,
      gripMode: 'two-handed',
    };
  }

  if (preferVersatileTwoHanded && isVersatileWeapon(weapon) && weapon.versatileDamageDice) {
    return {
      dice: weapon.versatileDamageDice,
      gripMode: 'versatile-two-handed',
    };
  }

  return {
    dice: weapon.damageDice,
    gripMode: 'one-handed',
  };
}

export function evaluateWeaponAttack(
  weapon: WeaponDefinition,
  modifiers: AbilityModifiersMap,
  options?: Pick<EvaluateWeaponSetOptions, 'preferVersatileTwoHanded'>,
): EvaluatedWeaponAttack {
  const resolvedAbility = resolveWeaponAbilityModifier(weapon, modifiers);
  const { dice, gripMode } = resolveWeaponDamageDice(
    weapon,
    options?.preferVersatileTwoHanded ?? false,
  );

  const attackAbility = resolvedAbility.ability;
  const attackAbilityModifier = resolvedAbility.modifier;

  // By default damage uses the same ability as attack, unless overridden later by a rule/effect.
  const damageAbility = attackAbility;
  const damageAbilityModifier = modifiers[damageAbility];

  const attackBonusFormatted = formatSigned(attackAbilityModifier);
  const attackRollExpression = formatD20Roll(attackAbilityModifier);
  const damageExpression = formatDiceWithModifier(dice, damageAbilityModifier);
  const damageTypeSuffix = weapon.damageType ? ` ${weapon.damageType.toLowerCase()}` : '';

  return {
    weapon,
    isUnarmed: false,
    gripMode,
    attackAbility,
    attackAbilityModifier,
    damageAbility,
    damageAbilityModifier,
    isFinesseChoice: resolvedAbility.isFinesseChoice,
    attackBonusFormatted,
    attackRollExpression,
    damageDice: dice,
    damageExpression,
    damageSummary: `${damageExpression}${damageTypeSuffix}`,
  };
}

export function evaluateUnarmedStrike(modifiers: AbilityModifiersMap): EvaluatedWeaponAttack {
  const strModifier = modifiers[AbilityKey.Strength] ?? 0;
  const flatDamage = computeUnarmedDamageValue(strModifier);

  return {
    weapon: null,
    isUnarmed: true,
    gripMode: 'unarmed',
    attackAbility: AbilityKey.Strength,
    attackAbilityModifier: strModifier,
    damageAbility: AbilityKey.Strength,
    damageAbilityModifier: strModifier,
    isFinesseChoice: false,
    attackBonusFormatted: formatSigned(strModifier),
    attackRollExpression: formatD20Roll(strModifier),
    damageDice: '',
    damageExpression: `${flatDamage}`,
    damageSummary: `${flatDamage} bludgeoning`,
  };
}

export function evaluateWeaponSet(
  setNumber: WeaponSetNumber,
  slots: WeaponSetSlots,
  modifiers: AbilityModifiersMap,
  weaponLookup: ReadonlyMap<string, WeaponDefinition>,
  options?: EvaluateWeaponSetOptions,
): EvaluatedWeaponSet {
  const leftWeapon = slots.leftHandWeaponId
    ? (weaponLookup.get(slots.leftHandWeaponId) ?? null)
    : null;
  const rightWeapon = slots.rightHandWeaponId
    ? (weaponLookup.get(slots.rightHandWeaponId) ?? null)
    : null;

  const attacks: EvaluatedWeaponAttack[] = [];
  const bothHandsFree = !leftWeapon && !rightWeapon;

  const twoHandedWeapon = isTwoHandedWeapon(leftWeapon)
    ? leftWeapon
    : isTwoHandedWeapon(rightWeapon)
      ? rightWeapon
      : null;

  if (twoHandedWeapon) {
    attacks.push(evaluateWeaponAttack(twoHandedWeapon, modifiers));
  } else {
    const singleWeaponEquipped = Boolean(leftWeapon) !== Boolean(rightWeapon);
    const preferVersatile = options?.preferVersatileTwoHanded ?? singleWeaponEquipped;

    if (leftWeapon) {
      attacks.push(
        evaluateWeaponAttack(leftWeapon, modifiers, {
          preferVersatileTwoHanded: preferVersatile && !rightWeapon,
        }),
      );
    }

    if (rightWeapon) {
      attacks.push(
        evaluateWeaponAttack(rightWeapon, modifiers, {
          preferVersatileTwoHanded: preferVersatile && !leftWeapon,
        }),
      );
    }
  }

  if (attacks.length === 0 && bothHandsFree && options?.includeUnarmedWhenEmpty) {
    attacks.push(evaluateUnarmedStrike(modifiers));
  }

  return {
    setNumber,
    attacks,
  };
}

export function evaluateAllWeaponSets(
  weaponSets: CharacterWeaponSets | null | undefined,
  modifiers: AbilityModifiersMap,
  weaponLookup: ReadonlyMap<string, WeaponDefinition>,
  options?: EvaluateWeaponSetOptions,
): EvaluatedWeaponSet[] {
  const sets = weaponSets ?? createEmptyWeaponSets();

  return [
    evaluateWeaponSet(1, sets.set1, modifiers, weaponLookup, options),
    evaluateWeaponSet(2, sets.set2, modifiers, weaponLookup, options),
  ];
}
