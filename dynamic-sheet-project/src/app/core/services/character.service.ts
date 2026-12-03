import { computed, Service, Signal, signal, WritableSignal } from '@angular/core';
import { Character } from '../models/character.model';

@Service()
export class CharacterService {
  private characters: WritableSignal<Character[]> = signal([]);
  public readonly charactersList = this.characters.asReadonly();
  private activeCharacterId: WritableSignal<string | null> = signal(null);

  public activeCharacter: Signal<Character | null> = computed(() => {
    const id = this.activeCharacterId();
    return this.characters().find((character) => character.id === id) || null;
  });

  public selectCharacter(id: string | null): void {
    this.activeCharacterId.set(id);
  }

  public addCharacter(character: Character): void {
    this.characters.update((currentCharacters) => [...currentCharacters, character]);
  }

  public removeCharacter(id: string): void {
    this.characters.update((currentCharacters) =>
      currentCharacters.filter((character) => character.id !== id),
    );
    if (this.activeCharacterId() === id) {
      this.activeCharacterId.set(null);
    }
  }

  public updateCharacter(updatedCharacter: Character): void {
    this.characters.update((currentCharacters) =>
      currentCharacters.map((character) =>
        character.id === updatedCharacter.id ? updatedCharacter : character,
      ),
    );
  }
}
