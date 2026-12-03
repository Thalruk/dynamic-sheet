import { Component, inject, output, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';
import { CharacterService } from '../../../../core/services/character.service';
import { CharacterImportModal } from '../character-import-modal/character-import-modal';
import { CharacterModal } from '../character-modal/character-modal';

type CharacterModalState = { mode: 'create' } | { mode: 'edit'; character: Character } | null;

@Component({
  selector: 'app-characters-tab',
  imports: [CharacterModal, CharacterImportModal],
  templateUrl: './characters-tab.html',
})
export class CharactersTab {
  protected readonly characterService = inject(CharacterService);
  public readonly selectCharacter = output<void>();

  protected readonly modalState = signal<CharacterModalState>(null);
  protected readonly isImportModalOpen = signal(false);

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
    this.modalState.set({ mode: 'edit', character });
  }

  protected openCreateModal(): void {
    this.modalState.set({ mode: 'create' });
  }

  protected closeModal(): void {
    this.modalState.set(null);
  }

  protected openImportModal(): void {
    this.isImportModalOpen.set(true);
  }

  protected closeImportModal(): void {
    this.isImportModalOpen.set(false);
  }

  protected onCharacterSaved(character: Character): void {
    const currentModal = this.modalState();

    if (currentModal?.mode === 'create') {
      this.characterService.addCharacter(character);
      this.onSelect(character.id);
    } else if (currentModal?.mode === 'edit') {
      this.characterService.updateCharacter(character);
    }

    this.closeModal();
  }
}
