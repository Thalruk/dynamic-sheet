import {
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { AbilityKey } from '../../../../core/models/ability.model';
import {
  ABILITY_FIELDS,
  Character,
  CharacterStats,
  createDefaultStats,
} from '../../../../core/models/character.model';
import { ModalStateService } from '../../../../core/services/modal-state.service';

interface CharacterFormState {
  name: string;
  level: number;
  hitDice: number;
  maxHp: number;
  armorClass: number;
  stats: CharacterStats;
}

function createInitialFormState(character: Character | null | undefined): CharacterFormState {
  if (!character) {
    return {
      name: 'New Character',
      level: 1,
      hitDice: 6,
      maxHp: 10,
      armorClass: 10,
      stats: createDefaultStats(10),
    };
  }

  return {
    name: character.name,
    level: character.level,
    hitDice: character.hitDice,
    maxHp: character.hitPoints.maximum,
    armorClass: character.armorClass,
    stats: { ...character.stats },
  };
}

@Component({
  selector: 'app-character-modal',
  standalone: true,
  templateUrl: './character-modal.html',
})
export class CharacterModal implements OnInit, OnDestroy {
  public readonly character = input<Character | null | undefined>(null);
  public readonly closed = output<void>();
  public readonly saved = output<Character>();

  protected readonly abilityFields = ABILITY_FIELDS;
  protected readonly isEditing = computed(() => Boolean(this.character()));
  protected readonly form = signal<CharacterFormState>(createInitialFormState(null));

  private readonly modalStateService = inject(ModalStateService);

  constructor() {
    effect(() => {
      this.form.set(createInitialFormState(this.character()));
    });
  }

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

  protected updateField<K extends keyof Omit<CharacterFormState, 'stats'>>(
    field: K,
    value: CharacterFormState[K],
  ): void {
    this.form.update((current) => ({
      ...current,
      [field]: value,
    }));
  }

  protected updateNumberField(
    field: 'level' | 'hitDice' | 'maxHp' | 'armorClass',
    rawValue: string,
  ): void {
    this.updateField(field, Number(rawValue));
  }

  protected updateStat(key: AbilityKey, rawValue: string): void {
    const parsed = Number(rawValue);
    const nextValue = Number.isFinite(parsed) ? parsed : 10;

    this.form.update((current) => ({
      ...current,
      stats: {
        ...current.stats,
        [key]: nextValue,
      },
    }));
  }

  protected onCancel(): void {
    this.closed.emit();
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    const currentForm = this.form();
    const existing = this.character();

    const cleanName = currentForm.name.trim() || 'Unnamed Character';
    const level = Math.max(1, Math.trunc(currentForm.level) || 1);
    const hitDice = Math.max(4, Math.trunc(currentForm.hitDice) || 6);
    const maxHp = Math.max(1, Math.trunc(currentForm.maxHp) || 1);
    const armorClass = Math.max(1, Math.trunc(currentForm.armorClass) || 10);

    const savedCharacter: Character = {
      id: existing?.id ?? crypto.randomUUID(),
      name: cleanName,
      level,
      hitDice,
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
      armorClass,
      stats: { ...currentForm.stats },
      weaponSets: existing?.weaponSets,
      armorId: existing?.armorId ?? null,
      notes: existing?.notes,
      customSkills: existing?.customSkills,
    };

    this.saved.emit(savedCharacter);
  }
}
