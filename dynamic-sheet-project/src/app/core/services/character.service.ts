import { computed, inject, Service, Signal, signal, WritableSignal } from '@angular/core';
import {
  Character,
  CharacterWeaponSets,
  createEmptyWeaponSets,
  WeaponSetSlots,
} from '../models/character.model';
import { ActiveEffectInstance, EffectDefinition } from '../models/effect.model';
import { SkillDefinition } from '../models/skill.model';
import { EffectsCatalogService } from './effects-catalog.service';

export type WeaponHand = 'left' | 'right';
export type WeaponSetNumber = 1 | 2;
export type WeaponSetKey = 'set1' | 'set2';

@Service()
export class CharacterService {
  private readonly effectsCatalogService = inject(EffectsCatalogService);
  private readonly characters: WritableSignal<Character[]> = signal([]);
  private readonly activeCharacterId: WritableSignal<string | null> = signal(null);

  public readonly charactersList: Signal<Character[]> = this.characters.asReadonly();

  public readonly activeCharacter: Signal<Character | null> = computed(() => {
    const activeId = this.activeCharacterId();
    if (!activeId) {
      return null;
    }

    return this.characters().find((character) => character.id === activeId) ?? null;
  });

  public selectCharacter(id: string | null): void {
    this.activeCharacterId.set(id);
  }

  public setCharacters(characters: Character[]): void {
    this.characters.set(characters);
  }

  public addCharacter(character: Character): void {
    this.characters.update((current) => [...current, character]);
  }

  public removeCharacter(id: string): void {
    this.characters.update((current) => current.filter((character) => character.id !== id));

    if (this.activeCharacterId() === id) {
      this.activeCharacterId.set(null);
    }
  }

  public updateCharacter(updatedCharacter: Character): void {
    this.characters.update((current) =>
      current.map((character) =>
        character.id === updatedCharacter.id ? updatedCharacter : character,
      ),
    );
  }

  public updateCharacterNotes(characterId: string, notes: string): void {
    const target = this.findCharacterById(characterId);
    if (!target || target.notes === notes) {
      return;
    }

    this.updateCharacter({
      ...target,
      notes,
    });
  }

  public addCustomSkill(characterId: string, skill: SkillDefinition): void {
    const target = this.findCharacterById(characterId);
    if (!target) {
      return;
    }

    const existing = target.customSkills ?? [];
    this.updateCharacter({
      ...target,
      customSkills: [...existing, { ...skill, isCustom: true }],
    });
  }

  public updateCustomSkill(characterId: string, updatedSkill: SkillDefinition): void {
    const target = this.findCharacterById(characterId);
    if (!target) {
      return;
    }

    const existing = target.customSkills ?? [];
    this.updateCharacter({
      ...target,
      customSkills: existing.map((skill) =>
        skill.id === updatedSkill.id ? { ...updatedSkill, isCustom: true } : skill,
      ),
    });
  }

  public removeCustomSkill(characterId: string, skillId: string): void {
    const target = this.findCharacterById(characterId);
    if (!target) {
      return;
    }

    const existing = target.customSkills ?? [];
    this.updateCharacter({
      ...target,
      customSkills: existing.filter((skill) => skill.id !== skillId),
    });
  }

  public addActiveEffect(characterId: string, effectDef: EffectDefinition): void {
    const target = this.findCharacterById(characterId);
    if (!target) {
      return;
    }

    const instance: ActiveEffectInstance = {
      instanceId: crypto.randomUUID(),
      effectId: effectDef.id,
      snapshot: effectDef,
    };

    const existing = target.activeEffects ?? [];
    this.updateCharacter({
      ...target,
      activeEffects: [...existing, instance],
    });
  }

  public removeActiveEffect(characterId: string, instanceId: string): void {
    const target = this.findCharacterById(characterId);
    if (!target) {
      return;
    }

    const existing = target.activeEffects ?? [];
    this.updateCharacter({
      ...target,
      activeEffects: existing.filter((item) => item.instanceId !== instanceId),
    });
  }

  public saveCatalogEffect(effectDef: EffectDefinition): void {
    const saved = this.effectsCatalogService.upsertCustomEffect(effectDef);

    this.characters.update((current) =>
      current.map((character) => {
        const existingActive = character.activeEffects ?? [];
        const nextActive = existingActive.map((inst) =>
          inst.effectId === saved.id || (saved.overridesId && inst.effectId === saved.overridesId)
            ? { ...inst, effectId: saved.id, snapshot: saved }
            : inst,
        );

        return {
          ...character,
          activeEffects: nextActive,
        };
      }),
    );
  }

  public deleteCatalogEffect(effectId: string): void {
    const { removed, restoredBuiltin } = this.effectsCatalogService.removeCustomEffect(effectId);
    if (!removed) {
      return;
    }

    const canonicalBuiltin = restoredBuiltin
      ? (this.effectsCatalogService.getBuiltinById(restoredBuiltin.id) ?? restoredBuiltin)
      : null;

    this.characters.update((current) =>
      current.map((character) => {
        const existingActive = character.activeEffects ?? [];
        const nextActive = existingActive
          .map((inst) => {
            if (inst.effectId !== effectId) {
              return inst;
            }
            if (canonicalBuiltin) {
              return {
                ...inst,
                effectId: canonicalBuiltin.id,
                snapshot: canonicalBuiltin,
              };
            }
            return null;
          })
          .filter((inst): inst is ActiveEffectInstance => inst !== null);

        return {
          ...character,
          activeEffects: nextActive,
        };
      }),
    );
  }

  public setCharacterHandWeapon(
    characterId: string,
    setNumber: WeaponSetNumber,
    hand: WeaponHand,
    weaponId: string | null,
    isTwoHanded: boolean,
  ): void {
    const target = this.findCharacterById(characterId);
    if (!target) {
      return;
    }

    const currentSets: CharacterWeaponSets = target.weaponSets ?? createEmptyWeaponSets();
    const setKey: WeaponSetKey = setNumber === 1 ? 'set1' : 'set2';
    const nextSlots = this.computeNextWeaponSlots(currentSets[setKey], hand, weaponId, isTwoHanded);

    this.updateCharacter({
      ...target,
      weaponSets: {
        ...currentSets,
        [setKey]: nextSlots,
      },
    });
  }

  public setCharacterArmor(characterId: string, armorId: string | null): void {
    const target = this.findCharacterById(characterId);
    if (!target || target.armorId === armorId) {
      return;
    }

    this.updateCharacter({
      ...target,
      armorId,
    });
  }

  private findCharacterById(characterId: string): Character | undefined {
    return this.characters().find((character) => character.id === characterId);
  }

  private computeNextWeaponSlots(
    currentSlots: WeaponSetSlots,
    hand: WeaponHand,
    weaponId: string | null,
    isTwoHanded: boolean,
  ): WeaponSetSlots {
    if (isTwoHanded) {
      return hand === 'left'
        ? { leftHandWeaponId: weaponId, rightHandWeaponId: null }
        : { leftHandWeaponId: null, rightHandWeaponId: weaponId };
    }

    return hand === 'left'
      ? { ...currentSlots, leftHandWeaponId: weaponId }
      : { ...currentSlots, rightHandWeaponId: weaponId };
  }
}
