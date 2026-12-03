import { Component, effect, inject, signal, WritableSignal } from '@angular/core';
import { CharacterService } from './core/services/character.service';
import { Character } from './core/models/character.model';
import { MatTabGroup, MatTab } from '@angular/material/tabs';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatSelect, MatOption } from '@angular/material/select';

export type ThemeMode = 'system' | 'dark' | 'light';

@Component({
  selector: 'app-root',
  imports: [MatTabGroup, MatTab, MatFormField, MatLabel, MatSelect, MatOption],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Dynamic RPG Sheet');

  characterService = inject(CharacterService);

  public themeMode: WritableSignal<ThemeMode> = signal('dark');
  public selectedTabIndex: WritableSignal<number> = signal(0);

  constructor() {
    effect(() => {
      const mode = this.themeMode();
      document.body.style.colorScheme = mode === 'system' ? 'dark light' : mode;
    });
  }

  public setTheme(mode: ThemeMode): void {
    this.themeMode.set(mode);
  }

  public createDefaultCharacter(): void {
    const defaultCharacter: Character = {
      id: crypto.randomUUID(),
      name: 'Default Character',
      level: 1,
      hitDice: 6,
      hitPoints: {
        maximum: 10,
        current: 10,
        temporary: 0,
      },
      armorClass: 10,
      stats: {
        strength: 10,
        dexterity: 10,
        constitution: 10,
        wisdom: 10,
        intelligence: 10,
        charisma: 10,
      },
    };
    this.characterService.addCharacter(defaultCharacter);
    this.onSelectCharacter(defaultCharacter.id);
  }

  public onDeleteCharacter(event: Event, characterId: string): void {
    event.stopPropagation();
    this.characterService.removeCharacter(characterId);
  }

  public onSelectCharacter(characterId: string): void {
    this.characterService.selectCharacter(characterId);
    this.selectedTabIndex.set(1);
  }

  public onImportClick(): void {}
}
