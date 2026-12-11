import { Component, inject, output, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';
import { CharacterService } from '../../../../core/services/character.service';
import {
  downloadJsonFile,
  serializeCharacterJson,
} from '../../../../core/utils/character-io.utils';
import { CharacterImportModal } from '../character-import-modal/character-import-modal';
import { CharacterModal } from '../character-modal/character-modal';
import { ConfirmModal } from '../../../confirm-modal/confirm-modal';

type CharacterModalState = { mode: 'create' } | { mode: 'edit'; character: Character } | null;

@Component({
  selector: 'app-characters-tab',
  imports: [CharacterModal, CharacterImportModal, ConfirmModal],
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

  protected onDelete(event: Event, character: Character): void {
    event.stopPropagation();
    this.pendingDeleteCharacter.set(character);
  }

  protected onEdit(event: Event, character: Character): void {
    event.stopPropagation();
    this.modalState.set({ mode: 'edit', character });
  }

  protected cancelDeleteCharacter(): void {
    this.pendingDeleteCharacter.set(null);
  }

  protected onExport(event: Event, character: Character): void {
    event.stopPropagation();
    const safeSlug =
      character.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'character';
    downloadJsonFile(`${safeSlug}.json`, serializeCharacterJson(character));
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

  protected confirmDeleteCharacter(): void {
    const target = this.pendingDeleteCharacter();
    if (!target) {
      return;
    }

    this.characterService.removeCharacter(target.id);
    this.pendingDeleteCharacter.set(null);
  }

  protected closeImportModal(): void {
    this.isImportModalOpen.set(false);
  }
  protected readonly pendingDeleteCharacter = signal<Character | null>(null);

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

  protected onCharacterImported(character: Character): void {
    this.characterService.addCharacter(character);
    this.closeImportModal();
  }
}
