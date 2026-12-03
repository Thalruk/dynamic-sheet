import { Component, effect, input, output, signal } from '@angular/core';
import { Character } from '../../../../core/models/character.model';

type StatKey = keyof Character['stats'];

interface StatField {
  key: StatKey;
  label: string;
}

@Component({
  selector: 'app-character-modal',
  standalone: true,
  templateUrl: './character-modal.html',
})
export class CharacterModal {
  public readonly character = input<Character | null | undefined>(null);
  public readonly closed = output<void>();
  public readonly saved = output<Character>();

  protected readonly statFields: StatField[] = [
    { key: 'strength', label: 'Strength' },
    { key: 'dexterity', label: 'Dexterity' },
    { key: 'constitution', label: 'Constitution' },
    { key: 'intelligence', label: 'Intelligence' },
    { key: 'wisdom', label: 'Wisdom' },
    { key: 'charisma', label: 'Charisma' },
  ];

  protected readonly name = signal('New Character');
  protected readonly level = signal(1);
  protected readonly hitDice = signal(6);
  protected readonly maxHp = signal(10);
  protected readonly armorClass = signal(10);

  protected readonly stats = signal<Character['stats']>({
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
  });

  constructor() {
    effect(() => {
      const current = this.character();

      if (current) {
        this.name.set(current.name);
        this.level.set(current.level);
        this.hitDice.set(current.hitDice);
        this.maxHp.set(current.hitPoints.maximum);
        this.armorClass.set(current.armorClass);
        this.stats.set({ ...current.stats });
      } else {
        this.name.set('New Character');
        this.level.set(1);
        this.hitDice.set(6);
        this.maxHp.set(10);
        this.armorClass.set(10);
        this.stats.set({
          strength: 10,
          dexterity: 10,
          constitution: 10,
          intelligence: 10,
          wisdom: 10,
          charisma: 10,
        });
      }
    });
  }

  protected updateStat(key: StatKey, rawValue: string): void {
    const value = Number(rawValue) || 10;
    this.stats.update((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  protected onCancel(): void {
    this.closed.emit();
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    const existing = this.character();
    const cleanName = this.name().trim() || 'Unnamed Character';
    const maxHp = Math.max(1, Number(this.maxHp()) || 1);

    const result: Character = {
      id: existing?.id ?? crypto.randomUUID(),
      name: cleanName,
      level: Math.max(1, Number(this.level()) || 1),
      hitDice: Math.max(4, Number(this.hitDice()) || 6),
      hitPoints: existing
        ? {
            ...existing.hitPoints,
            maximum: maxHp,
            current: Math.min(existing.hitPoints.current, maxHp),
          }
        : {
            maximum: maxHp,
            current: maxHp,
            temporary: 0,
          },
      armorClass: Math.max(1, Number(this.armorClass()) || 10),
      stats: { ...this.stats() },
    };

    this.saved.emit(result);
  }
}
