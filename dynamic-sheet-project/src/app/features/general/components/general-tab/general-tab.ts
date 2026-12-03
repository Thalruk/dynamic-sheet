import { Component, computed, inject, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';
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

const ABILITY_DEFINITIONS: ReadonlyArray<{ key: StatKey; label: string }> = [
  { key: 'strength', label: 'Strength' },
  { key: 'dexterity', label: 'Dexterity' },
  { key: 'constitution', label: 'Constitution' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'wisdom', label: 'Wisdom' },
  { key: 'charisma', label: 'Charisma' },
];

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

  protected readonly abilities = computed<AbilityRow[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    return ABILITY_DEFINITIONS.map(({ key, label }) => {
      const baseScore = current.stats[key];

      // Future hook: add race bonuses, equipment bonuses, and active effect modifiers here.
      const extraScoreEntries: BreakdownEntry[] = [];
      const scoreCalc = buildAbilityScoreCalculation(baseScore, extraScoreEntries);

      const modifier = getAbilityModifier(scoreCalc.total);
      const baseModifier = getAbilityModifier(baseScore);
      const modifierTone = getDeltaTone(modifier - baseModifier);

      // Future hook: add proficiency bonus, equipment, or effect modifiers for saving throws.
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
}
