import { Component, computed, inject } from '@angular/core';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import { AbilityModifiersMap } from '../../../../core/models/ability.model';
import {
  CharacterWeaponSets,
  createEmptyWeaponSets,
  WeaponSetSlots,
} from '../../../../core/models/character.model';
import { WeaponDefinition } from '../../../../core/models/item.model';
import {
  CharacterService,
  WeaponHand,
  WeaponSetNumber,
} from '../../../../core/services/character.service';
import { computeAbilityModifiers } from '../../../../core/utils/character-roll.utils';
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

  private readonly weaponById = computed(
    () => new Map<string, WeaponDefinition>(this.weapons.map((weapon) => [weapon.id, weapon])),
  );
  protected readonly weaponOptions: readonly EquipmentOption[] = this.weapons.map((weapon) => ({
    id: weapon.id,
    label: `${weapon.name} (${weapon.damageDice})`,
  }));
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

    const leftHand: ResolvedHandSlot = {
      weapon: leftIsTwoHanded ? leftWeapon : rightIsTwoHanded ? rightWeapon : leftWeapon,
      lockedByTwoHanded: rightIsTwoHanded && !leftIsTwoHanded,
    };

    const rightHand: ResolvedHandSlot = {
      weapon: rightIsTwoHanded ? rightWeapon : leftIsTwoHanded ? leftWeapon : rightWeapon,
      lockedByTwoHanded: leftIsTwoHanded && !rightIsTwoHanded,
    };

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
