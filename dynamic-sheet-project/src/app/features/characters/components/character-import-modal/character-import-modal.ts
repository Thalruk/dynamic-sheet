import { Component, HostListener, inject, OnDestroy, OnInit, output, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';
import { ModalStateService } from '../../../../core/services/modal-state.service';
import { parseSingleCharacterJson } from '../../../../core/utils/character-io.utils';

@Component({
  selector: 'app-character-import-modal',
  standalone: true,
  templateUrl: './character-import-modal.html',
})
export class CharacterImportModal implements OnInit, OnDestroy {
  public readonly closed = output<void>();
  public readonly imported = output<Character>();

  protected readonly rawJson = signal('');
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly previewCharacter = signal<Character | null>(null);

  private readonly modalStateService = inject(ModalStateService);

  public ngOnInit(): void {
    this.modalStateService.registerModalOpen();
  }

  public ngOnDestroy(): void {
    this.modalStateService.registerModalClose();
  }

  @HostListener('window:keydown.escape', ['$event'])
  protected onEscapeKey(event: Event): void {
    event.preventDefault();
    this.onCancel();
  }

  protected onJsonInput(value: string): void {
    this.rawJson.set(value);
    this.revalidate(value);
  }

  protected onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      this.rawJson.set(text);
      this.revalidate(text);
    };
    reader.onerror = () => {
      this.previewCharacter.set(null);
      this.errorMessage.set('Failed to read selected file.');
    };
    reader.readAsText(file);
  }

  protected onImport(): void {
    const outcome = parseSingleCharacterJson(this.rawJson(), { regenerateId: true });
    if (!outcome.ok || !outcome.data) {
      this.previewCharacter.set(null);
      this.errorMessage.set(outcome.error ?? 'Invalid character JSON.');
      return;
    }

    this.errorMessage.set(null);
    this.imported.emit(outcome.data);
  }

  protected onCancel(): void {
    this.closed.emit();
  }

  private revalidate(text: string): void {
    if (!text.trim()) {
      this.previewCharacter.set(null);
      this.errorMessage.set(null);
      return;
    }

    const outcome = parseSingleCharacterJson(text, { regenerateId: false });
    if (outcome.ok && outcome.data) {
      this.errorMessage.set(null);
      this.previewCharacter.set(outcome.data);
    } else {
      this.previewCharacter.set(null);
      this.errorMessage.set(outcome.error ?? 'Invalid character JSON.');
    }
  }
}
