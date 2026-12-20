import { Component, computed, inject } from '@angular/core';
import { BUILTIN_ARMORS } from '../../../../core/data/builtin-armors';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import { AbilityKey, AbilityModifiersMap } from '../../../../core/models/ability.model';
import {
  ABILITY_FIELDS,
  CharacterWeaponSets,
  createEmptyWeaponSets,
  WeaponSetSlots,
} from '../../../../core/models/character.model';
import { ArmorDefinition, WeaponDefinition } from '../../../../core/models/item.model';
import {
  CharacterService,
  WeaponHand,
  WeaponSetNumber,
} from '../../../../core/services/character.service';
import { computeArmorClass } from '../../../../core/utils/armor-combat.utils';
import { getAbilityModifier } from '../../../../core/utils/character-roll.utils';
import { aggregateActiveEffects } from '../../../../core/utils/effect-combat.utils';
import {
  EvaluatedWeaponAttack,
  evaluateWeaponSet,
  isTwoHandedWeapon,
} from '../../../../core/utils/weapon-combat.utils';
import { EquipmentOption, EquipmentSlotSelect } from '../equipment-slot/equipment-slot';

export interface ResolvedHandSlot {
  weapon: WeaponDefinition | null;
  lockedByTwoHanded: boolean;
}

export interface ResolvedWeaponSetView {
  setNumber: WeaponSetNumber;
  leftHand: ResolvedHandSlot;
  rightHand: ResolvedHandSlot;
  weaponSummaries: EvaluatedWeaponAttack[];
}

@Component({
  selector: 'app-equipment-tab',
  standalone: true,
  templateUrl: './equipment-tab.html',
  imports: [EquipmentSlotSelect],
})
export class EquipmentTab {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;
  protected readonly weapons: readonly WeaponDefinition[] = BUILTIN_WEAPONS;
  protected readonly armors: readonly ArmorDefinition[] = BUILTIN_ARMORS;

  private readonly weaponById = computed(
    () => new Map<string, WeaponDefinition>(this.weapons.map((weapon) => [weapon.id, weapon])),
  );

  private readonly armorById = computed(
    () => new Map<string, ArmorDefinition>(this.armors.map((armor) => [armor.id, armor])),
  );

  protected readonly weaponOptions: readonly EquipmentOption[] = this.weapons.map((weapon) => ({
    id: weapon.id,
    label: weapon.damageDice ? `${weapon.name} (${weapon.damageDice})` : weapon.name,
  }));

  protected readonly armorOptions: readonly EquipmentOption[] = this.armors.map((armor) => ({
    id: armor.id,
    label: `${armor.name} (${armor.armorClassBase}${
      armor.dexCap === null ? ' + DEX' : armor.dexCap > 0 ? ` + DEX max ${armor.dexCap}` : ''
    })`,
  }));

  private readonly abilityModifiers = computed<AbilityModifiersMap | null>(() => {
    const currentChar = this.character();
    if (!currentChar) {
      return null;
    }

    const effectBonuses = aggregateActiveEffects(currentChar.activeEffects).abilityBonuses;
    const modifiers = {} as AbilityModifiersMap;

    for (const field of ABILITY_FIELDS) {
      const base = currentChar.stats[field.key] ?? 10;
      const bonus = effectBonuses[field.key] ?? 0;
      modifiers[field.key] = getAbilityModifier(base + bonus);
    }

    return modifiers;
  });

  protected readonly equippedArmor = computed<ArmorDefinition | null>(() => {
    const armorId = this.character()?.armorId ?? null;
    return armorId ? (this.armorById().get(armorId) ?? null) : null;
  });

  protected readonly computedArmorClass = computed<number | null>(() => {
    const currentChar = this.character();
    const modifiers = this.abilityModifiers();
    if (!currentChar || !modifiers) {
      return null;
    }

    const baseAc = computeArmorClass(this.equippedArmor(), modifiers[AbilityKey.Dexterity] ?? 0);
    const effects = aggregateActiveEffects(currentChar.activeEffects);
    return baseAc + effects.acBonus;
  });

  protected readonly strengthRequirementWarning = computed<boolean>(() => {
    const currentChar = this.character();
    const armor = this.equippedArmor();
    if (!currentChar || !armor?.strengthRequirement) {
      return false;
    }

    const strBonus =
      aggregateActiveEffects(currentChar.activeEffects).abilityBonuses[AbilityKey.Strength] ?? 0;
    const effectiveStr = currentChar.stats[AbilityKey.Strength] + strBonus;
    return effectiveStr < armor.strengthRequirement;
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

  protected onHandChange(
    setNumber: WeaponSetNumber,
    hand: WeaponHand,
    weaponId: string | null,
  ): void {
    const currentChar = this.character();
    if (!currentChar) {
      return;
    }

    const selectedWeapon = weaponId ? (this.weaponById().get(weaponId) ?? null) : null;

    this.characterService.setCharacterHandWeapon(
      currentChar.id,
      setNumber,
      hand,
      weaponId,
      isTwoHandedWeapon(selectedWeapon),
    );
  }

  protected onArmorChange(armorId: string | null): void {
    const currentChar = this.character();
    if (!currentChar) {
      return;
    }

    this.characterService.setCharacterArmor(currentChar.id, armorId);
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

    const leftIsTwoHanded = isTwoHandedWeapon(leftWeapon);
    const rightIsTwoHanded = isTwoHandedWeapon(rightWeapon);

    const twoHandedWeapon = leftIsTwoHanded ? leftWeapon : rightIsTwoHanded ? rightWeapon : null;

    const leftHand: ResolvedHandSlot = twoHandedWeapon
      ? { weapon: twoHandedWeapon, lockedByTwoHanded: !leftIsTwoHanded }
      : { weapon: leftWeapon, lockedByTwoHanded: false };

    const rightHand: ResolvedHandSlot = twoHandedWeapon
      ? { weapon: twoHandedWeapon, lockedByTwoHanded: !rightIsTwoHanded }
      : { weapon: rightWeapon, lockedByTwoHanded: false };

    const evaluatedSet = evaluateWeaponSet(setNumber, slots, modifiers, byId);
    const weaponSummaries = evaluatedSet.attacks.filter(
      (attack): attack is EvaluatedWeaponAttack & { weapon: WeaponDefinition } =>
        attack.weapon !== null,
    );

    return {
      setNumber,
      leftHand,
      rightHand,
      weaponSummaries,
    };
  }
}
