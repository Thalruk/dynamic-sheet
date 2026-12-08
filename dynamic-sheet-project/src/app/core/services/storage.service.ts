import { effect, inject, Service } from '@angular/core';
import { Character } from '../models/character.model';
import { CharacterService } from './character.service';

const CHARACTERS_STORAGE_KEY = 'dynamic_sheet.characters.v1';

@Service()
export class StorageService {
  private readonly characterService = inject(CharacterService);

  constructor() {
    this.load();
    effect(() => {
      const characters = this.characterService.charactersList();
      this.save(characters);
    });
  }

  public save(characters: Character[]): void {
    try {
      console.log('Saving characters to storage:', characters);
      localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify(characters));
    } catch {}
  }

  public load(): void {
    try {
      const raw = localStorage.getItem(CHARACTERS_STORAGE_KEY);
      if (!raw) {
        return;
      }

      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.characterService.setCharacters(parsed as Character[]);
      }
    } catch (error) {
      console.error('Failed to load characters from storage:', error);
    }
  }
}
