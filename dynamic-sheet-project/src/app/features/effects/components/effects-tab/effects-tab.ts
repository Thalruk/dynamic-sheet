import { Component, computed, inject, signal } from '@angular/core';
import { BUILTIN_EFFECTS } from '../../../../core/data/builtin-effects';
import { ActiveEffectInstance, EffectDefinition } from '../../../../core/models/effect.model';
import { CharacterService } from '../../../../core/services/character.service';
import { EffectModal } from '../effect-modal/effect-modal';

type EffectModalState = { mode: 'create' } | { mode: 'edit'; effect: EffectDefinition } | null;

@Component({
  selector: 'app-effects-tab',
  standalone: true,
  imports: [EffectModal],
  templateUrl: './effects-tab.html',
})
export class EffectsTab {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;

  protected readonly searchQuery = signal('');
  protected readonly dropdownOpen = signal(false);
  protected readonly modalState = signal<EffectModalState>(null);

  private readonly customEffects = signal<EffectDefinition[]>([]);
  private readonly activeEffectsByCharacter = signal<Record<string, ActiveEffectInstance[]>>({});

  protected readonly catalogEffects = computed<EffectDefinition[]>(() => {
    const customs = this.customEffects();
    const overriddenBuiltinIds = new Set(
      customs.map((item) => item.overridesId).filter((id): id is string => Boolean(id)),
    );

    const builtins = BUILTIN_EFFECTS.filter((item) => !overriddenBuiltinIds.has(item.id));
    return [...customs, ...builtins].sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly filteredCatalog = computed<EffectDefinition[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const items = this.catalogEffects();
    if (!q) {
      return items;
    }

    return items.filter((item) => item.name.toLowerCase().includes(q));
  });

  protected readonly activeEffects = computed<ActiveEffectInstance[]>(() => {
    const char = this.character();
    if (!char) {
      return [];
    }

    return this.activeEffectsByCharacter()[char.id] ?? [];
  });

  protected onSearchFocus(): void {
    this.dropdownOpen.set(true);
  }

  protected onSearchBlur(): void {
    setTimeout(() => this.dropdownOpen.set(false), 120);
  }

  protected onSelectCatalogEffect(effect: EffectDefinition): void {
    const char = this.character();
    if (!char) {
      return;
    }

    const instance: ActiveEffectInstance = {
      instanceId: crypto.randomUUID(),
      effectId: effect.id,
      snapshot: effect,
    };

    this.activeEffectsByCharacter.update((map) => ({
      ...map,
      [char.id]: [...(map[char.id] ?? []), instance],
    }));

    this.searchQuery.set('');
    this.dropdownOpen.set(false);
  }

  protected removeActiveEffect(instanceId: string): void {
    const char = this.character();
    if (!char) {
      return;
    }

    this.activeEffectsByCharacter.update((map) => ({
      ...map,
      [char.id]: (map[char.id] ?? []).filter((item) => item.instanceId !== instanceId),
    }));
  }

  protected openCreateModal(): void {
    this.modalState.set({ mode: 'create' });
  }

  protected openEditModal(effect: EffectDefinition): void {
    this.modalState.set({ mode: 'edit', effect });
  }

  protected closeModal(): void {
    this.modalState.set(null);
  }

  protected onEffectSaved(saved: EffectDefinition): void {
    const state = this.modalState();
    if (!state) {
      return;
    }

    this.customEffects.update((list) => {
      const exists = list.some((item) => item.id === saved.id);
      return exists ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved];
    });

    const char = this.character();
    if (char) {
      this.activeEffectsByCharacter.update((map) => ({
        ...map,
        [char.id]: (map[char.id] ?? []).map((inst) =>
          inst.effectId === saved.id || inst.effectId === saved.overridesId
            ? { ...inst, effectId: saved.id, snapshot: saved }
            : inst,
        ),
      }));
    }

    this.closeModal();
  }

  protected onEffectDeleted(effectId: string): void {
    this.customEffects.update((list) => list.filter((item) => item.id !== effectId));
    this.closeModal();
  }

  protected formatModifiers(effect: EffectDefinition): string {
    const parts: string[] = [];
    const m = effect.modifiers;

    if (m.acBonus !== undefined && m.acBonus !== 0) {
      parts.push(`AC ${m.acBonus > 0 ? `+${m.acBonus}` : m.acBonus}`);
    }
    if (m.attackBonusFormula) {
      parts.push(`ATK ${m.attackBonusFormula}`);
    }
    if (m.saveBonusFormula) {
      parts.push(`SAVE ${m.saveBonusFormula}`);
    }
    if (m.skillBonusFormula) {
      parts.push(`SKILL ${m.skillBonusFormula}`);
    }

    return parts.length > 0 ? parts.join(' · ') : 'No modifiers';
  }
}
