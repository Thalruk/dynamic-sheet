import { Component, computed, inject, signal } from '@angular/core';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import {
  ABILITY_FIELDS,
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
import { CharacterService, WeaponSetNumber } from '../../../../core/services/character.service';
import {
  buildAbilityScoreCalculation,
  buildSavingThrowRoll,
  CalculatedRoll,
  CalculatedScore,
  computeAbilityModifiers,
  formatD20Roll,
  formatSigned,
  getAbilityModifier,
} from '../../../../core/utils/character-roll.utils';
import {
  AbilityKey,
  AbilityModifiersMap,
  MartialAbilityKey,
} from '../../../../core/models/ability.model';

type DeltaTone = 'positive' | 'negative' | 'neutral';

interface AbilityRow {
  key: AbilityKey;
  label: string;
  shortLabel: string;
  scoreCalc: CalculatedScore;
  modifier: number;
  modifierTone: DeltaTone;
  savingThrow: CalculatedRoll;
  savingThrowTone: DeltaTone;
}

interface WeaponAttackPreview {
  weapon: WeaponDefinition;
  usedAbility: MartialAbilityKey;
  abilityModifier: number;
  isFinesseChoice: boolean;
  attackRollExpression: string;
  damageExpression: string;
}

interface WeaponSetPreview {
  setNumber: WeaponSetNumber;
  weapons: WeaponAttackPreview[];
}

function isTwoHanded(weapon: WeaponDefinition | null): boolean {
  return weapon ? hasWeaponProperty(weapon, WeaponProperty.TwoHanded) : false;
}

function formatDamageExpression(dice: string, modifier: number): string {
  if (!dice) {
    return `${Math.max(0, 1 + modifier)}`;
  }

  if (modifier === 0) {
    return dice;
  }

  return modifier > 0 ? `${dice} + ${modifier}` : `${dice} ${modifier}`;
}

function getDeltaTone(delta: number): DeltaTone {
  if (delta > 0) {
    return 'positive';
  }
  if (delta < 0) {
    return 'negative';
  }
  return 'neutral';
}

@Component({
  selector: 'app-general-tab',
  standalone: true,
  templateUrl: './general-tab.html',
})
export class GeneralTab {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;
  protected readonly notes = signal('');

  private readonly weaponById = new Map<string, WeaponDefinition>(
    BUILTIN_WEAPONS.map((weapon) => [weapon.id, weapon]),
  );

  protected readonly abilities = computed<AbilityRow[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    return ABILITY_FIELDS.map(({ key, label, shortLabel }) => {
      const baseScore = current.stats[key];
      const scoreCalc = buildAbilityScoreCalculation(baseScore, []);

      const modifier = getAbilityModifier(scoreCalc.total);
      const baseModifier = getAbilityModifier(baseScore);
      const modifierTone = getDeltaTone(modifier - baseModifier);

      const savingThrow = buildSavingThrowRoll(label, modifier, []);
      const savingThrowTone = getDeltaTone(savingThrow.bonusDelta);

      return {
        key,
        label,
        shortLabel,
        scoreCalc,
        modifier,
        modifierTone,
        savingThrow,
        savingThrowTone,
      };
    });
  });

  protected readonly weaponSetPreviews = computed<WeaponSetPreview[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    const modifiers: AbilityModifiersMap = computeAbilityModifiers(current.stats);
    const sets: CharacterWeaponSets = current.weaponSets ?? createEmptyWeaponSets();

    return [
      this.buildSetPreview(1, sets.set1, modifiers),
      this.buildSetPreview(2, sets.set2, modifiers),
    ];
  });

  protected readonly activeWeaponSets = computed<WeaponSetPreview[]>(() =>
    this.weaponSetPreviews().filter((setPreview) => setPreview.weapons.length > 0),
  );

  protected readonly hasAnyWeapon = computed<boolean>(() => this.activeWeaponSets().length > 0);

  protected formatModifier(value: number): string {
    return formatSigned(value);
  }

  protected toneTextClass(tone: DeltaTone): string {
    if (tone === 'positive') {
      return 'text-emerald-400';
    }
    if (tone === 'negative') {
      return 'text-rose-400';
    }
    return '';
  }

  protected toneCardBorderClass(tone: DeltaTone): string {
    if (tone === 'positive') {
      return 'border-emerald-500/50';
    }
    if (tone === 'negative') {
      return 'border-rose-500/50';
    }
    return '';
  }

  protected getAbilityTone(delta: number): DeltaTone {
    return getDeltaTone(delta);
  }

  private buildSetPreview(
    setNumber: WeaponSetNumber,
    slots: WeaponSetSlots,
    modifiers: AbilityModifiersMap,
  ): WeaponSetPreview {
    const leftWeapon = slots.leftHandWeaponId
      ? (this.weaponById.get(slots.leftHandWeaponId) ?? null)
      : null;
    const rightWeapon = slots.rightHandWeaponId
      ? (this.weaponById.get(slots.rightHandWeaponId) ?? null)
      : null;

    const selectedWeapons: WeaponDefinition[] = [];
    if (leftWeapon && isTwoHanded(leftWeapon)) {
      selectedWeapons.push(leftWeapon);
    } else if (rightWeapon && isTwoHanded(rightWeapon)) {
      selectedWeapons.push(rightWeapon);
    } else {
      if (leftWeapon) {
        selectedWeapons.push(leftWeapon);
      }
      if (rightWeapon) {
        selectedWeapons.push(rightWeapon);
      }
    }

    const weapons: WeaponAttackPreview[] = selectedWeapons.map((weapon) => {
      const resolved = resolveWeaponAbilityModifier(weapon, modifiers);
      return {
        weapon,
        usedAbility: resolved.ability,
        abilityModifier: resolved.modifier,
        isFinesseChoice: resolved.isFinesseChoice,
        attackRollExpression: formatD20Roll(resolved.modifier),
        damageExpression: formatDamageExpression(weapon.damageDice, resolved.modifier),
      };
    });

    return { setNumber, weapons };
  }
}
