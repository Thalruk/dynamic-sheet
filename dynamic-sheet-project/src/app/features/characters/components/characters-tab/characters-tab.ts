import { Component, inject, output, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';
import { CharacterService } from '../../../../core/services/character.service';
import { CharacterModal } from '../character-modal/character-modal';

@Component({
  selector: 'app-characters-tab',
  imports: [CharacterModal],
  templateUrl: 'characters-tab.html',
})
export class CharactersTab {
  protected readonly characterService = inject(CharacterService);

  public readonly selectCharacter = output<void>();
  public readonly importRequested = output<void>();

  protected readonly modalCharacter = signal<Character | null | undefined>(undefined);

  protected onSelect(characterId: string): void {
    this.characterService.selectCharacter(characterId);
    this.selectCharacter.emit();
  }

  protected onDelete(event: Event, characterId: string): void {
    event.stopPropagation();
    this.characterService.removeCharacter(characterId);
  }

  protected onEdit(event: Event, character: Character): void {
    event.stopPropagation();
    this.modalCharacter.set(character);
  }

  protected openCreateModal(): void {
    this.modalCharacter.set(null);
  }

  protected closeModal(): void {
    this.modalCharacter.set(undefined);
  }

  protected onCharacterSaved(character: Character): void {
    if (this.modalCharacter() === null) {
      this.characterService.addCharacter(character);
      this.onSelect(character.id);
    } else {
      this.characterService.updateCharacter(character);
    }

    this.closeModal();
  }
}
