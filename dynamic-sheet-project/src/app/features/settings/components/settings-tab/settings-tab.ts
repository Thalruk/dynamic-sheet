import { Component, inject, input, output, signal } from '@angular/core';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect, MatSelectChange } from '@angular/material/select';
import { THEME_OPTIONS, ThemeMode } from '../../../../core/models/theme.model';
import { CharacterService } from '../../../../core/services/character.service';
import { StorageService } from '../../../../core/services/storage.service';
import {
  downloadJsonFile,
  parseCharactersBackupJson,
  serializeCharactersBackupJson,
} from '../../../../core/utils/character-io.utils';
import { ConfirmModal } from '../../../confirm-modal/confirm-modal';

@Component({
  selector: 'app-settings-tab',
  standalone: true,
  imports: [MatFormField, MatLabel, MatSelect, MatOption, ConfirmModal],
  templateUrl: './settings-tab.html',
})
export class SettingsTab {
  private readonly characterService = inject(CharacterService);
  private readonly storageService = inject(StorageService);

  public readonly themeMode = input.required<ThemeMode>();
  public readonly themeChange = output<ThemeMode>();

  protected readonly themeOptions = THEME_OPTIONS;
  protected readonly clearedNotice = signal(false);
  protected readonly backupNotice = signal<string | null>(null);
  protected readonly backupError = signal<string | null>(null);
  protected readonly backupJsonText = signal('');

  protected onThemeSelectionChange(event: MatSelectChange<ThemeMode>): void {
    this.themeChange.emit(event.value);
  }

  protected onExportAll(): void {
    const characters = this.characterService.charactersList();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(
      `dynamic-sheet-backup-${dateStamp}.json`,
      serializeCharactersBackupJson(characters),
    );
    this.backupError.set(null);
    this.backupNotice.set(`Exported ${characters.length} character(s).`);
  }

  protected onBackupFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement | null;
    const file = inputEl?.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      this.backupJsonText.set(text);
      this.applyBackupJson(text);
    };
    reader.onerror = () => {
      this.backupNotice.set(null);
      this.backupError.set('Failed to read backup file.');
    };
    reader.readAsText(file);
  }

  protected onImportBackupText(): void {
    this.applyBackupJson(this.backupJsonText());
  }

  protected onClearAllData(): void {
    this.storageService.clearAllData();
    this.clearedNotice.set(true);
    this.backupNotice.set(null);
    this.backupError.set(null);
  }

  protected readonly isClearConfirmOpen = signal(false);

  protected requestClearAllData(): void {
    this.isClearConfirmOpen.set(true);
  }

  protected cancelClearAllData(): void {
    this.isClearConfirmOpen.set(false);
  }

  protected confirmClearAllData(): void {
    this.storageService.clearAllData();
    this.isClearConfirmOpen.set(false);
    this.clearedNotice.set(true);
    this.backupNotice.set(null);
    this.backupError.set(null);
  }

  private applyBackupJson(rawText: string): void {
    const outcome = parseCharactersBackupJson(rawText);
    if (!outcome.ok || !outcome.data) {
      this.backupNotice.set(null);
      this.backupError.set(outcome.error ?? 'Invalid backup JSON.');
      return;
    }

    const importedCharacters = outcome.data;
    const currentActiveId = this.characterService.activeCharacter()?.id ?? null;

    this.characterService.setCharacters(importedCharacters);
    if (
      currentActiveId &&
      !importedCharacters.some((character) => character.id === currentActiveId)
    ) {
      this.characterService.selectCharacter(null);
    }

    this.backupError.set(null);
    this.clearedNotice.set(false);
    this.backupNotice.set(`Imported ${importedCharacters.length} character(s).`);
  }
}
