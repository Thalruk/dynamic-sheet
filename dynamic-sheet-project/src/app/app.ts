import { Component, computed, effect, inject, signal, WritableSignal } from '@angular/core';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { ThemeMode, toColorScheme } from './core/models/theme.model';
import { CharacterService } from './core/services/character.service';
import { CharactersTab } from './features/characters/components/characters-tab/characters-tab';
import { EquipmentTab } from './features/equipment/components/equipment-tab/equipment-tab';
import { GeneralTab } from './features/general/components/general-tab/general-tab';
import { SettingsTab } from './features/settings/components/settings-tab/settings-tab';
import { StorageService } from './core/services/storage.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatTabGroup, MatTab, CharactersTab, GeneralTab, EquipmentTab, SettingsTab],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Dynamic RPG Sheet');
  protected readonly characterService = inject(CharacterService);
  protected readonly storageService = inject(StorageService);

  public readonly themeMode: WritableSignal<ThemeMode> = signal('dark');
  public readonly selectedTabIndex: WritableSignal<number> = signal(0);
  public readonly hasActiveCharacter = computed(() =>
    Boolean(this.characterService.activeCharacter()),
  );

  constructor() {
    effect(() => {
      document.body.style.colorScheme = toColorScheme(this.themeMode());
    });
  }

  public setTheme(mode: ThemeMode): void {
    this.themeMode.set(mode);
  }

  public openActiveCharacterTab(): void {
    this.selectedTabIndex.set(1);
  }
}
