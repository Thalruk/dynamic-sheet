import { Component, computed, inject, signal } from '@angular/core';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import {
  Character,
  CharacterWeaponSets,
  WeaponSetSlots,
} from '../../../../core/models/character.model';
import {
  AbilityKey,
  AbilityModifiersMap,
  resolveWeaponAbilityModifier,
  WeaponDefinition,
  WeaponProperty,
} from '../../../../core/models/item.model';
import { CharacterService } from '../../../../core/services/character.service';
import {
  BreakdownEntry,
  buildAbilityScoreCalculation,
  buildSavingThrowRoll,
  CalculatedRoll,
  CalculatedScore,
  formatSigned,
  getAbilityModifier,
} from '../../../../core/utils/character-roll.utils';

type StatKey = keyof Character['stats'];
type DeltaTone = 'positive' | 'negative' | 'neutral';

interface AbilityRow {
  key: StatKey;
  label: string;
  scoreCalc: CalculatedScore;
  modifier: number;
  modifierTone: DeltaTone;
  savingThrow: CalculatedRoll;
  savingThrowTone: DeltaTone;
}

interface WeaponAttackPreview {
  weapon: WeaponDefinition;
  usedAbility: AbilityKey.Strength | AbilityKey.Dexterity;
  abilityModifier: number;
  isFinesseChoice: boolean;
  attackRollExpression: string;
  damageExpression: string;
}

interface WeaponSetPreview {
  setNumber: 1 | 2;
  weapons: WeaponAttackPreview[];
}

const ABILITY_DEFINITIONS: ReadonlyArray<{ key: StatKey; label: string }> = [
  { key: 'strength', label: 'Strength' },
  { key: 'dexterity', label: 'Dexterity' },
  { key: 'constitution', label: 'Constitution' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'wisdom', label: 'Wisdom' },
  { key: 'charisma', label: 'Charisma' },
];

const EMPTY_WEAPON_SETS: CharacterWeaponSets = {
  set1: { leftHandWeaponId: null, rightHandWeaponId: null },
  set2: { leftHandWeaponId: null, rightHandWeaponId: null },
};

function isTwoHanded(weapon: WeaponDefinition | null): boolean {
  return Boolean(weapon?.properties.includes(WeaponProperty.TwoHanded));
}

function formatDamageExpression(dice: string, modifier: number): string {
  if (!dice) {
    return `${Math.max(0, 1 + modifier)}`;
  }

  if (modifier === 0) {
    return dice;
  }

  return modifier > 0 ? `${dice} +${modifier}` : `${dice} ${modifier}`;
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
  protected readonly activeWeaponSets = computed<WeaponSetPreview[]>(() =>
    this.weaponSetPreviews().filter((setPreview) => setPreview.weapons.length > 0),
  );

  protected readonly hasAnyWeapon = computed<boolean>(() => this.activeWeaponSets().length > 0);

  protected readonly abilities = computed<AbilityRow[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    return ABILITY_DEFINITIONS.map(({ key, label }) => {
      const baseScore = current.stats[key];

      const extraScoreEntries: BreakdownEntry[] = [];
      const scoreCalc = buildAbilityScoreCalculation(baseScore, extraScoreEntries);

      const modifier = getAbilityModifier(scoreCalc.total);
      const baseModifier = getAbilityModifier(baseScore);
      const modifierTone = getDeltaTone(modifier - baseModifier);

      const extraSaveEntries: BreakdownEntry[] = [];
      const savingThrow = buildSavingThrowRoll(label, modifier, extraSaveEntries);
      const savingThrowTone = getDeltaTone(savingThrow.bonusDelta);

      return {
        key,
        label,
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

    const modifiers: AbilityModifiersMap = {
      [AbilityKey.Strength]: getAbilityModifier(current.stats.strength),
      [AbilityKey.Dexterity]: getAbilityModifier(current.stats.dexterity),
      [AbilityKey.Constitution]: getAbilityModifier(current.stats.constitution),
      [AbilityKey.Intelligence]: getAbilityModifier(current.stats.intelligence),
      [AbilityKey.Wisdom]: getAbilityModifier(current.stats.wisdom),
      [AbilityKey.Charisma]: getAbilityModifier(current.stats.charisma),
    };

    const sets = current.weaponSets ?? EMPTY_WEAPON_SETS;

    return [
      this.buildSetPreview(1, sets.set1, modifiers),
      this.buildSetPreview(2, sets.set2, modifiers),
    ];
  });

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
    setNumber: 1 | 2,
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
    if (isTwoHanded(leftWeapon) && leftWeapon) {
      selectedWeapons.push(leftWeapon);
    } else if (isTwoHanded(rightWeapon) && rightWeapon) {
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
        attackRollExpression: `1d20 ${formatSigned(resolved.modifier)}`,
        damageExpression: formatDamageExpression(weapon.damageDice, resolved.modifier),
      };
    });

    return { setNumber, weapons };
  }
}
