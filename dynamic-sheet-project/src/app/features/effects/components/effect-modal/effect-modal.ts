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
import { EffectDefinition, EffectModifiers } from '../../../../core/models/effect.model';
import { ModalStateService } from '../../../../core/services/modal-state.service';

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

  protected readonly isEditing = computed(() => Boolean(this.effect()));
  protected readonly name = signal('');
  protected readonly acBonus = signal<string>('');
  protected readonly attackBonusFormula = signal('');
  protected readonly saveBonusFormula = signal('');
  protected readonly skillBonusFormula = signal('');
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

    const modifiers: EffectModifiers = {
      ...(parsedAc !== undefined ? { acBonus: Math.trunc(parsedAc) } : {}),
      ...(this.attackBonusFormula().trim()
        ? { attackBonusFormula: this.attackBonusFormula().trim() }
        : {}),
      ...(this.saveBonusFormula().trim()
        ? { saveBonusFormula: this.saveBonusFormula().trim() }
        : {}),
      ...(this.skillBonusFormula().trim()
        ? { skillBonusFormula: this.skillBonusFormula().trim() }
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
