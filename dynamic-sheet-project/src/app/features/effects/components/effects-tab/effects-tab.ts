import { Component, computed, inject, signal } from '@angular/core';
import { ABILITY_FIELDS } from '../../../../core/models/character.model';
import { ActiveEffectInstance, EffectDefinition } from '../../../../core/models/effect.model';
import { CharacterService } from '../../../../core/services/character.service';
import { EffectsCatalogService } from '../../../../core/services/effects-catalog.service';
import { EffectModal } from '../effect-modal/effect-modal';

type EffectModalState = { mode: 'create' } | { mode: 'edit'; effect: EffectDefinition } | null;

const ABILITY_SHORT_LABEL_BY_KEY = new Map(
  ABILITY_FIELDS.map((field) => [field.key, field.shortLabel]),
);

@Component({
  selector: 'app-effects-tab',
  standalone: true,
  imports: [EffectModal],
  templateUrl: './effects-tab.html',
})
export class EffectsTab {
  protected readonly characterService = inject(CharacterService);
  protected readonly effectsCatalogService = inject(EffectsCatalogService);
  protected readonly character = this.characterService.activeCharacter;

  protected readonly searchQuery = signal('');
  protected readonly dropdownOpen = signal(false);
  protected readonly modalState = signal<EffectModalState>(null);

  protected readonly customCatalogEffects = this.effectsCatalogService.customEffects;

  protected readonly filteredCatalog = computed<EffectDefinition[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const items = this.effectsCatalogService.catalogEffects();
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

    return char.activeEffects ?? [];
  });

  protected onSearchFocus(): void {
    this.dropdownOpen.set(true);
  }

  protected onSearchContainerFocusOut(event: FocusEvent): void {
    const container = event.currentTarget as HTMLElement | null;
    const nextFocused = event.relatedTarget as Node | null;
    if (container && nextFocused && container.contains(nextFocused)) {
      return;
    }

    this.dropdownOpen.set(false);
  }

  protected onSelectCatalogEffect(effectDef: EffectDefinition): void {
    const char = this.character();
    if (!char) {
      return;
    }

    this.characterService.addActiveEffect(char.id, effectDef);
    this.searchQuery.set('');
    this.dropdownOpen.set(false);
  }

  protected removeActiveEffect(instanceId: string): void {
    const char = this.character();
    if (!char) {
      return;
    }

    this.characterService.removeActiveEffect(char.id, instanceId);
  }

  protected deleteCatalogEffect(effectId: string): void {
    this.characterService.deleteCatalogEffect(effectId);
  }

  protected openCreateModal(): void {
    this.modalState.set({ mode: 'create' });
  }

  protected openEditModal(effectDef: EffectDefinition): void {
    this.dropdownOpen.set(false);
    this.modalState.set({ mode: 'edit', effect: effectDef });
  }

  protected closeModal(): void {
    this.modalState.set(null);
  }

  protected onEffectSaved(saved: EffectDefinition): void {
    if (!this.modalState()) {
      return;
    }

    this.characterService.saveCatalogEffect(saved);
    this.closeModal();
  }

  protected onEffectDeleted(effectId: string): void {
    this.characterService.deleteCatalogEffect(effectId);
    this.closeModal();
  }

  protected formatModifiers(effectDef: EffectDefinition): string {
    const parts: string[] = [];
    const m = effectDef.modifiers;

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
    if (m.abilityBonuses) {
      for (const [key, val] of Object.entries(m.abilityBonuses)) {
        if (typeof val === 'number' && val !== 0) {
          const shortLabel =
            ABILITY_SHORT_LABEL_BY_KEY.get(key as keyof typeof m.abilityBonuses) ?? key;
          parts.push(`${shortLabel} ${val > 0 ? `+${val}` : val}`);
        }
      }
    }

    return parts.length > 0 ? parts.join(' · ') : 'No modifiers';
  }
}
