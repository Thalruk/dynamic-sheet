import { Component, computed, inject, signal } from '@angular/core';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import {
  AbilityKey,
  AbilityModifiersMap,
  resolveWeaponAbilityModifier,
  WeaponDefinition,
  WeaponProperty,
} from '../../../../core/models/item.model';
import { CharacterService } from '../../../../core/services/character.service';
import { formatSigned, getAbilityModifier } from '../../../../core/utils/character-roll.utils';

export interface WeaponSetSlots {
  leftHandWeaponId: string | null;
  rightHandWeaponId: string | null;
}

export interface CharacterWeaponSets {
  set1: WeaponSetSlots;
  set2: WeaponSetSlots;
}

export interface ResolvedHandSlot {
  weapon: WeaponDefinition | null;
  lockedByTwoHanded: boolean;
}

export interface WeaponAttackSummary {
  weapon: WeaponDefinition;
  usedAbility: AbilityKey.Strength | AbilityKey.Dexterity;
  abilityModifier: number;
  isFinesseChoice: boolean;
  attackBonusFormatted: string;
  damageExpression: string;
}

export interface ResolvedWeaponSetView {
  setNumber: 1 | 2;
  leftHand: ResolvedHandSlot;
  rightHand: ResolvedHandSlot;
  weaponSummaries: WeaponAttackSummary[];
}

const EMPTY_SETS: CharacterWeaponSets = {
  set1: { leftHandWeaponId: null, rightHandWeaponId: null },
  set2: { leftHandWeaponId: null, rightHandWeaponId: null },
};

function isTwoHanded(weapon: WeaponDefinition | null): boolean {
  return Boolean(weapon?.properties.includes(WeaponProperty.TwoHanded));
}

function formatDamageRoll(dice: string, modifier: number): string {
  if (modifier === 0) {
    return dice;
  }
  return modifier > 0 ? `${dice} +${modifier}` : `${dice} ${modifier}`;
}

@Component({
  selector: 'app-equipment-tab',
  standalone: true,
  templateUrl: './equipment-tab.html',
})
export class EquipmentTab {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;

  protected readonly weapons: ReadonlyArray<WeaponDefinition> = BUILTIN_WEAPONS;

  // Temporary per-character weapon sets until persisted on Character/service.
  private readonly setsByCharacterId = signal<Record<string, CharacterWeaponSets>>({});

  private readonly weaponById = computed(() => {
    return new Map(this.weapons.map((weapon) => [weapon.id, weapon]));
  });

  private readonly abilityModifiers = computed<AbilityModifiersMap | null>(() => {
    const currentChar = this.character();
    if (!currentChar) {
      return null;
    }

    return {
      [AbilityKey.Strength]: getAbilityModifier(currentChar.stats.strength),
      [AbilityKey.Dexterity]: getAbilityModifier(currentChar.stats.dexterity),
      [AbilityKey.Constitution]: getAbilityModifier(currentChar.stats.constitution),
      [AbilityKey.Intelligence]: getAbilityModifier(currentChar.stats.intelligence),
      [AbilityKey.Wisdom]: getAbilityModifier(currentChar.stats.wisdom),
      [AbilityKey.Charisma]: getAbilityModifier(currentChar.stats.charisma),
    };
  });

  protected readonly resolvedSets = computed<ResolvedWeaponSetView[]>(() => {
    const currentChar = this.character();
    const modifiers = this.abilityModifiers();
    if (!currentChar || !modifiers) {
      return [];
    }

    const sets = this.setsByCharacterId()[currentChar.id] ?? EMPTY_SETS;
    return [this.resolveSet(1, sets.set1, modifiers), this.resolveSet(2, sets.set2, modifiers)];
  });

  protected onHandChange(setNumber: 1 | 2, hand: 'left' | 'right', rawWeaponId: string): void {
    const currentChar = this.character();
    if (!currentChar) {
      return;
    }

    const weaponId = rawWeaponId || null;
    const selectedWeapon = weaponId ? (this.weaponById().get(weaponId) ?? null) : null;
    const twoHanded = isTwoHanded(selectedWeapon);

    this.setsByCharacterId.update((map) => {
      const prev = map[currentChar.id] ?? EMPTY_SETS;
      const targetKey = setNumber === 1 ? 'set1' : 'set2';
      const currentSlotSet = prev[targetKey];

      let nextSlotSet: WeaponSetSlots;

      if (hand === 'left') {
        nextSlotSet = twoHanded
          ? { leftHandWeaponId: weaponId, rightHandWeaponId: null }
          : { ...currentSlotSet, leftHandWeaponId: weaponId };
      } else {
        nextSlotSet = twoHanded
          ? { leftHandWeaponId: null, rightHandWeaponId: weaponId }
          : { ...currentSlotSet, rightHandWeaponId: weaponId };
      }

      return {
        ...map,
        [currentChar.id]: {
          ...prev,
          [targetKey]: nextSlotSet,
        },
      };
    });
  }

  private resolveSet(
    setNumber: 1 | 2,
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

    const resolvedLeft: ResolvedHandSlot = {
      weapon: leftIsTwoHanded ? leftWeapon : rightIsTwoHanded ? rightWeapon : leftWeapon,
      lockedByTwoHanded: rightIsTwoHanded && !leftIsTwoHanded,
    };

    const resolvedRight: ResolvedHandSlot = {
      weapon: rightIsTwoHanded ? rightWeapon : leftIsTwoHanded ? leftWeapon : rightWeapon,
      lockedByTwoHanded: leftIsTwoHanded && !rightIsTwoHanded,
    };

    // Avoid duplicating a two-handed weapon that occupies both hands in the same set.
    const weaponsInSet: WeaponDefinition[] = [];
    if (leftIsTwoHanded && leftWeapon) {
      weaponsInSet.push(leftWeapon);
    } else if (rightIsTwoHanded && rightWeapon) {
      weaponsInSet.push(rightWeapon);
    } else {
      if (leftWeapon) {
        weaponsInSet.push(leftWeapon);
      }
      if (rightWeapon) {
        weaponsInSet.push(rightWeapon);
      }
    }

    const weaponSummaries: WeaponAttackSummary[] = weaponsInSet.map((weapon) => {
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
    });

    return {
      setNumber,
      leftHand: resolvedLeft,
      rightHand: resolvedRight,
      weaponSummaries,
    };
  }
}
