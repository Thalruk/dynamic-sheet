import { Component, computed, inject, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';
import { CharacterService } from '../../../../core/services/character.service';

type StatKey = keyof Character['stats'];

interface AbilityRow {
  key: StatKey;
  label: string;
  score: number;
  modifier: number;
  savingThrow: number;
}

const ABILITY_DEFINITIONS: ReadonlyArray<{ key: StatKey; label: string }> = [
  { key: 'strength', label: 'Strength' },
  { key: 'dexterity', label: 'Dexterity' },
  { key: 'constitution', label: 'Constitution' },
  { key: 'intelligence', label: 'Intelligence' },
  { key: 'wisdom', label: 'Wisdom' },
  { key: 'charisma', label: 'Charisma' },
];

function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

function formatSignedNumber(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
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
      const score = current.stats[key];
      const modifier = getAbilityModifier(score);
      // Placeholder until saving throw proficiencies are modeled on Character
      const savingThrow = modifier;

      return {
        key,
        label,
        score,
        modifier,
        savingThrow,
      };
    });
  });

  protected formatModifier(value: number): string {
    return formatSignedNumber(value);
  }
}
