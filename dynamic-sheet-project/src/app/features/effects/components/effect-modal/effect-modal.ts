import {
  Component,
  computed,
  HostListener,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { AbilityKey } from '../../../../core/models/ability.model';
import { ABILITY_FIELDS } from '../../../../core/models/character.model';
import { EffectDefinition, EffectModifiers } from '../../../../core/models/effect.model';
import { ModalStateService } from '../../../../core/services/modal-state.service';

type AbilityBonusFormState = Record<AbilityKey, string>;

function createEmptyAbilityBonusForm(
  source?: Partial<Record<AbilityKey, number>>,
): AbilityBonusFormState {
  return {
    [AbilityKey.Strength]: source?.[AbilityKey.Strength] ? String(source[AbilityKey.Strength]) : '',
    [AbilityKey.Dexterity]: source?.[AbilityKey.Dexterity]
      ? String(source[AbilityKey.Dexterity])
      : '',
    [AbilityKey.Constitution]: source?.[AbilityKey.Constitution]
      ? String(source[AbilityKey.Constitution])
      : '',
    [AbilityKey.Intelligence]: source?.[AbilityKey.Intelligence]
      ? String(source[AbilityKey.Intelligence])
      : '',
    [AbilityKey.Wisdom]: source?.[AbilityKey.Wisdom] ? String(source[AbilityKey.Wisdom]) : '',
    [AbilityKey.Charisma]: source?.[AbilityKey.Charisma] ? String(source[AbilityKey.Charisma]) : '',
  };
}

@Component({
  selector: 'app-effect-modal',
  standalone: true,
  templateUrl: './effect-modal.html',
})
export class EffectModal implements OnInit, OnDestroy {
  public readonly effect = input<EffectDefinition | null | undefined>(null);
  public readonly closed = output<void>();
  public readonly saved = output<EffectDefinition>();
  public readonly deleted = output<string>();

  protected readonly abilityFields = ABILITY_FIELDS;
  protected readonly isEditing = computed(() => Boolean(this.effect()));
  protected readonly name = signal('');
  protected readonly acBonus = signal<string>('');
  protected readonly attackBonusFormula = signal('');
  protected readonly saveBonusFormula = signal('');
  protected readonly skillBonusFormula = signal('');
  protected readonly abilityBonusesForm = signal<AbilityBonusFormState>(
    createEmptyAbilityBonusForm(),
  );
  protected readonly errorMessage = signal<string | null>(null);

  private readonly modalStateService = inject(ModalStateService);

  public ngOnInit(): void {
    this.modalStateService.registerModalOpen();
    const initial = this.effect();
    this.name.set(initial?.name ?? '');
    this.acBonus.set(
      initial?.modifiers.acBonus !== undefined ? String(initial.modifiers.acBonus) : '',
    );
    this.attackBonusFormula.set(initial?.modifiers.attackBonusFormula ?? '');
    this.saveBonusFormula.set(initial?.modifiers.saveBonusFormula ?? '');
    this.skillBonusFormula.set(initial?.modifiers.skillBonusFormula ?? '');
    this.abilityBonusesForm.set(createEmptyAbilityBonusForm(initial?.modifiers.abilityBonuses));
    this.errorMessage.set(null);
  }

  public ngOnDestroy(): void {
    this.modalStateService.registerModalClose();
  }

  @HostListener('window:keydown.escape', ['$event'])
  protected onEscapeKey(event: Event): void {
    event.preventDefault();
    this.onCancel();
  }

  protected updateAbilityBonus(key: AbilityKey, rawValue: string): void {
    this.abilityBonusesForm.update((current) => ({
      ...current,
      [key]: rawValue,
    }));
  }

  protected onCancel(): void {
    this.closed.emit();
  }

  protected onDelete(): void {
    const current = this.effect();
    if (!current) {
      return;
    }

    this.deleted.emit(current.id);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    const cleanName = this.name().trim();
    if (!cleanName) {
      this.errorMessage.set('Effect name is required.');
      return;
    }

    const rawAc = this.acBonus().trim();
    const parsedAc = rawAc ? Number(rawAc) : undefined;
    if (parsedAc !== undefined && !Number.isFinite(parsedAc)) {
      this.errorMessage.set('AC bonus must be a valid number.');
      return;
    }

    const parsedAbilityBonuses: Partial<Record<AbilityKey, number>> = {};
    const formAbilities = this.abilityBonusesForm();

    for (const field of this.abilityFields) {
      const rawVal = formAbilities[field.key].trim();
      if (!rawVal) {
        continue;
      }

      const parsed = Number(rawVal);
      if (!Number.isFinite(parsed)) {
        this.errorMessage.set(`${field.label} bonus must be a valid number.`);
        return;
      }

      const intVal = Math.trunc(parsed);
      if (intVal !== 0) {
        parsedAbilityBonuses[field.key] = intVal;
      }
    }

    const modifiers: EffectModifiers = {
      ...(parsedAc !== undefined && Math.trunc(parsedAc) !== 0
        ? { acBonus: Math.trunc(parsedAc) }
        : {}),
      ...(this.attackBonusFormula().trim()
        ? { attackBonusFormula: this.attackBonusFormula().trim() }
        : {}),
      ...(this.saveBonusFormula().trim()
        ? { saveBonusFormula: this.saveBonusFormula().trim() }
        : {}),
      ...(this.skillBonusFormula().trim()
        ? { skillBonusFormula: this.skillBonusFormula().trim() }
        : {}),
      ...(Object.keys(parsedAbilityBonuses).length > 0
        ? { abilityBonuses: parsedAbilityBonuses }
        : {}),
    };

    const existing = this.effect();
    const isOverrideOfBuiltin = Boolean(existing && !existing.isCustom);

    this.saved.emit({
      id: isOverrideOfBuiltin ? crypto.randomUUID() : (existing?.id ?? crypto.randomUUID()),
      name: cleanName,
      source: 'custom',
      isCustom: true,
      overridesId: isOverrideOfBuiltin ? existing!.id : existing?.overridesId,
      modifiers,
    });
  }
}
