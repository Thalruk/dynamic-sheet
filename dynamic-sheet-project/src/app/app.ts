import { Component, inject, Signal, signal, WritableSignal } from '@angular/core';
import { CharacterService } from './core/services/character.service';
import { Character } from './core/models/character.model';

@Component({
  selector: 'app-root',
  imports: [],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('Dynamic RPG Sheet');

  characterService = inject(CharacterService);

  public tabs: WritableSignal<Tabs> = signal(Tabs.General);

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
    this.characterService.selectCharacter(defaultCharacter.id);
  }

  public backToGeneralTab(): void {
    this.tabs.set(Tabs.General);
    this.characterService.selectCharacter(null);
  }

  public onDeleteCharacter(event: Event, characterId: string): void {
    event.stopPropagation();
    this.characterService.removeCharacter(characterId);
  }
}

enum Tabs {
  General = 'General',
  Equipment = 'Equipment',
  Effects = 'Effects',
}
