import { Component, computed, inject } from '@angular/core';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import {
  CharacterWeaponSets,
  createEmptyWeaponSets,
  WeaponSetSlots,
} from '../../../../core/models/character.model';
import {
  hasWeaponProperty,
  resolveWeaponAbilityModifier,
  WeaponDefinition,
  WeaponProperty,
} from '../../../../core/models/item.model';
import {
  CharacterService,
  WeaponHand,
  WeaponSetNumber,
} from '../../../../core/services/character.service';
import { computeAbilityModifiers, formatSigned } from '../../../../core/utils/character-roll.utils';
import { AbilityModifiersMap, MartialAbilityKey } from '../../../../core/models/ability.model';

export interface ResolvedHandSlot {
  weapon: WeaponDefinition | null;
  lockedByTwoHanded: boolean;
}

export interface WeaponAttackSummary {
  weapon: WeaponDefinition;
  usedAbility: MartialAbilityKey;
  abilityModifier: number;
  isFinesseChoice: boolean;
  attackBonusFormatted: string;
  damageExpression: string;
}

export interface ResolvedWeaponSetView {
  setNumber: WeaponSetNumber;
  leftHand: ResolvedHandSlot;
  rightHand: ResolvedHandSlot;
  weaponSummaries: WeaponAttackSummary[];
}

function isTwoHanded(weapon: WeaponDefinition | null): boolean {
  return weapon ? hasWeaponProperty(weapon, WeaponProperty.TwoHanded) : false;
}

function formatDamageRoll(dice: string, modifier: number): string {
  if (!dice) {
    return `${Math.max(0, 1 + modifier)}`;
  }

  if (modifier === 0) {
    return dice;
  }

  return modifier > 0 ? `${dice} +${modifier}` : `${dice} ${modifier}`;
}

function collectSetWeapons(
  leftWeapon: WeaponDefinition | null,
  rightWeapon: WeaponDefinition | null,
): WeaponDefinition[] {
  if (leftWeapon && isTwoHanded(leftWeapon)) {
    return [leftWeapon];
  }

  if (rightWeapon && isTwoHanded(rightWeapon)) {
    return [rightWeapon];
  }

  const result: WeaponDefinition[] = [];
  if (leftWeapon) {
    result.push(leftWeapon);
  }
  if (rightWeapon) {
    result.push(rightWeapon);
  }
  return result;
}

@Component({
  selector: 'app-equipment-tab',
  standalone: true,
  templateUrl: './equipment-tab.html',
})
export class EquipmentTab {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;
  protected readonly weapons: readonly WeaponDefinition[] = BUILTIN_WEAPONS;

  private readonly weaponById = computed(() => {
    return new Map<string, WeaponDefinition>(this.weapons.map((weapon) => [weapon.id, weapon]));
  });

  private readonly abilityModifiers = computed<AbilityModifiersMap | null>(() => {
    const currentChar = this.character();
    return currentChar ? computeAbilityModifiers(currentChar.stats) : null;
  });

  protected readonly resolvedSets = computed<ResolvedWeaponSetView[]>(() => {
    const currentChar = this.character();
    const modifiers = this.abilityModifiers();
    if (!currentChar || !modifiers) {
      return [];
    }

    const sets: CharacterWeaponSets = currentChar.weaponSets ?? createEmptyWeaponSets();
    return [this.resolveSet(1, sets.set1, modifiers), this.resolveSet(2, sets.set2, modifiers)];
  });

  protected onHandChange(setNumber: WeaponSetNumber, hand: WeaponHand, rawWeaponId: string): void {
    const currentChar = this.character();
    if (!currentChar) {
      return;
    }

    const weaponId = rawWeaponId || null;
    const selectedWeapon = weaponId ? (this.weaponById().get(weaponId) ?? null) : null;

    this.characterService.setCharacterHandWeapon(
      currentChar.id,
      setNumber,
      hand,
      weaponId,
      isTwoHanded(selectedWeapon),
    );
  }

  private resolveSet(
    setNumber: WeaponSetNumber,
    slots: WeaponSetSlots,
    modifiers: AbilityModifiersMap,
  ): ResolvedWeaponSetView {
    const byId = this.weaponById();
    const leftWeapon = slots.leftHandWeaponId ? (byId.get(slots.leftHandWeaponId) ?? null) : null;
    const rightWeapon = slots.rightHandWeaponId
      ? (byId.get(slots.rightHandWeaponId) ?? null)
      : null;

    const leftIsTwoHanded = isTwoHanded(leftWeapon);
    const rightIsTwoHanded = isTwoHanded(rightWeapon);

    const leftHand: ResolvedHandSlot = {
      weapon: leftIsTwoHanded ? leftWeapon : rightIsTwoHanded ? rightWeapon : leftWeapon,
      lockedByTwoHanded: rightIsTwoHanded && !leftIsTwoHanded,
    };

    const rightHand: ResolvedHandSlot = {
      weapon: rightIsTwoHanded ? rightWeapon : leftIsTwoHanded ? leftWeapon : rightWeapon,
      lockedByTwoHanded: leftIsTwoHanded && !rightIsTwoHanded,
    };

    const weaponSummaries: WeaponAttackSummary[] = collectSetWeapons(leftWeapon, rightWeapon).map(
      (weapon) => {
        const resolvedAbility = resolveWeaponAbilityModifier(weapon, modifiers);
        const mod = resolvedAbility.modifier;

        return {
          weapon,
          usedAbility: resolvedAbility.ability,
          abilityModifier: mod,
          isFinesseChoice: resolvedAbility.isFinesseChoice,
          attackBonusFormatted: formatSigned(mod),
          damageExpression: formatDamageRoll(weapon.damageDice, mod),
        };
      },
    );

    return {
      setNumber,
      leftHand,
      rightHand,
      weaponSummaries,
    };
  }
}
