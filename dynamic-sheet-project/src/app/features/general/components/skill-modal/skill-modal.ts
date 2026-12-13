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
import { SkillDefinition } from '../../../../core/models/skill.model';
import { ModalStateService } from '../../../../core/services/modal-state.service';

@Component({
  selector: 'app-skill-modal',
  standalone: true,
  templateUrl: './skill-modal.html',
})
export class SkillModal implements OnInit, OnDestroy {
  public readonly skill = input<SkillDefinition | null | undefined>(null);
  public readonly closed = output<void>();
  public readonly saved = output<SkillDefinition>();
  public readonly deleted = output<string>();

  protected readonly abilityFields = ABILITY_FIELDS;
  protected readonly isEditing = computed(() => Boolean(this.skill()));
  protected readonly name = signal('');
  protected readonly ability = signal<AbilityKey>(AbilityKey.Intelligence);
  protected readonly errorMessage = signal<string | null>(null);

  private readonly modalStateService = inject(ModalStateService);

  public ngOnInit(): void {
    this.modalStateService.registerModalOpen();
    const initial = this.skill();
    this.name.set(initial?.name ?? '');
    this.ability.set(initial?.ability ?? AbilityKey.Intelligence);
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

  protected onAbilityChange(rawValue: string): void {
    const matched = this.abilityFields.find((field) => field.key === rawValue);
    if (matched) {
      this.ability.set(matched.key);
    }
  }

  protected onCancel(): void {
    this.closed.emit();
  }

  protected onDelete(): void {
    const current = this.skill();
    if (!current) {
      return;
    }

    this.deleted.emit(current.id);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    const cleanName = this.name().trim();
    if (!cleanName) {
      this.errorMessage.set('Skill name is required.');
      return;
    }

    const existing = this.skill();
    this.saved.emit({
      id: existing?.id ?? crypto.randomUUID(),
      name: cleanName,
      ability: this.ability(),
      isCustom: true,
    });
  }
}
