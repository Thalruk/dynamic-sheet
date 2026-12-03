import { Component, effect, inject, signal, WritableSignal } from '@angular/core';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { ThemeMode, toColorScheme } from './core/models/theme.model';
import { CharacterService } from './core/services/character.service';
import { CharactersTab } from './features/characters/components/characters-tab/characters-tab';
import { SettingsTab } from './features/settings/components/settings-tab/settings-tab';
import { GeneralTab } from './features/general/components/general-tab/general-tab';
import { EquipmentTab } from './features/equipment/components/equipment-tab/equipment-tab';

@Component({
  selector: 'app-root',
  imports: [MatTabGroup, MatTab, CharactersTab, SettingsTab, GeneralTab, EquipmentTab],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Dynamic RPG Sheet');
  protected readonly characterService = inject(CharacterService);

  public readonly themeMode: WritableSignal<ThemeMode> = signal('dark');
  public readonly selectedTabIndex: WritableSignal<number> = signal(0);

  constructor() {
    effect(() => {
      document.body.style.colorScheme = toColorScheme(this.themeMode());
    });
  }

  public setTheme(mode: ThemeMode): void {
    this.themeMode.set(mode);
  }
}
