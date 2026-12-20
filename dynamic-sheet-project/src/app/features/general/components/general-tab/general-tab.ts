import { Component, computed, effect, inject, OnDestroy, signal } from '@angular/core';
import { BUILTIN_ARMORS } from '../../../../core/data/builtin-armors';
import { BUILTIN_SKILLS } from '../../../../core/data/builtin-skills';
import { BUILTIN_WEAPONS } from '../../../../core/data/builtin-weapons';
import { AbilityKey, AbilityModifiersMap } from '../../../../core/models/ability.model';
import { ABILITY_FIELDS } from '../../../../core/models/character.model';
import { ArmorDefinition, WeaponDefinition } from '../../../../core/models/item.model';
import { EvaluatedSkill, SkillDefinition } from '../../../../core/models/skill.model';
import { CharacterService, WeaponSetNumber } from '../../../../core/services/character.service';
import { computeArmorClass } from '../../../../core/utils/armor-combat.utils';
import {
  buildAbilityScoreCalculation,
  buildSavingThrowRoll,
  CalculatedRoll,
  CalculatedScore,
  computeAbilityModifiers,
  formatD20Roll,
  formatSigned,
  getAbilityModifier,
} from '../../../../core/utils/character-roll.utils';
import {
  EvaluatedWeaponAttack,
  evaluateAllWeaponSets,
} from '../../../../core/utils/weapon-combat.utils';
import { SkillModal } from '../skill-modal/skill-modal';

type DeltaTone = 'positive' | 'negative' | 'neutral';
type SkillModalState = { mode: 'create' } | { mode: 'edit'; skill: SkillDefinition } | null;

interface AbilityRow {
  key: AbilityKey;
  label: string;
  shortLabel: string;
  scoreCalc: CalculatedScore;
  modifier: number;
  modifierTone: DeltaTone;
  savingThrow: CalculatedRoll;
  savingThrowTone: DeltaTone;
}

interface WeaponSetPreview {
  setNumber: WeaponSetNumber;
  attacks: EvaluatedWeaponAttack[];
}

const NOTES_SAVE_DEBOUNCE_MS = 500;

function getDeltaTone(delta: number): DeltaTone {
  if (delta > 0) {
    return 'positive';
  }
  if (delta < 0) {
    return 'negative';
  }
  return 'neutral';
}

@Component({
  selector: 'app-general-tab',
  standalone: true,
  imports: [SkillModal],
  templateUrl: './general-tab.html',
})
export class GeneralTab implements OnDestroy {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;
  protected readonly notes = signal('');
  protected readonly skillModalState = signal<SkillModalState>(null);

  private syncedCharacterId: string | null = null;
  private saveNotesTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private readonly weaponById = new Map<string, WeaponDefinition>(
    BUILTIN_WEAPONS.map((weapon) => [weapon.id, weapon]),
  );

  private readonly armorById = new Map<string, ArmorDefinition>(
    BUILTIN_ARMORS.map((armor) => [armor.id, armor]),
  );

  constructor() {
    effect(() => {
      const current = this.character();
      if (!current) {
        this.clearPendingNotesSave();
        this.syncedCharacterId = null;
        this.notes.set('');
        this.skillModalState.set(null);
        return;
      }

      if (this.syncedCharacterId !== current.id) {
        this.clearPendingNotesSave();
        this.syncedCharacterId = current.id;
        this.notes.set(current.notes ?? '');
        this.skillModalState.set(null);
      }
    });
  }

  public ngOnDestroy(): void {
    this.flushNotesSave();
  }

  protected readonly equippedArmor = computed<ArmorDefinition | null>(() => {
    const armorId = this.character()?.armorId ?? null;
    return armorId ? (this.armorById.get(armorId) ?? null) : null;
  });

  protected readonly computedArmorClass = computed<number>(() => {
    const current = this.character();
    if (!current) {
      return 10;
    }

    const modifiers = computeAbilityModifiers(current.stats);
    return computeArmorClass(this.equippedArmor(), modifiers[AbilityKey.Dexterity] ?? 0);
  });

  protected readonly abilities = computed<AbilityRow[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    return ABILITY_FIELDS.map(({ key, label, shortLabel }) => {
      const baseScore = current.stats[key];
      const scoreCalc = buildAbilityScoreCalculation(baseScore, []);

      const modifier = getAbilityModifier(scoreCalc.total);
      const baseModifier = getAbilityModifier(baseScore);
      const modifierTone = getDeltaTone(modifier - baseModifier);

      const savingThrow = buildSavingThrowRoll(label, modifier, []);
      const savingThrowTone = getDeltaTone(savingThrow.bonusDelta);

      return {
        key,
        label,
        shortLabel,
        scoreCalc,
        modifier,
        modifierTone,
        savingThrow,
        savingThrowTone,
      };
    });
  });

  protected readonly skills = computed<EvaluatedSkill[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    const modifiers: AbilityModifiersMap = computeAbilityModifiers(current.stats);
    const shortLabelByKey = new Map<AbilityKey, string>(
      ABILITY_FIELDS.map((field) => [field.key, field.shortLabel]),
    );
    const abilityOrderByKey = new Map<AbilityKey, number>(
      ABILITY_FIELDS.map((field, index) => [field.key, index]),
    );

    const allDefinitions: SkillDefinition[] = [
      ...BUILTIN_SKILLS,
      ...(current.customSkills ?? []),
    ].sort((a, b) => {
      const abilityDiff =
        (abilityOrderByKey.get(a.ability) ?? Number.MAX_SAFE_INTEGER) -
        (abilityOrderByKey.get(b.ability) ?? Number.MAX_SAFE_INTEGER);
      if (abilityDiff !== 0) {
        return abilityDiff;
      }

      return a.name.localeCompare(b.name);
    });

    return allDefinitions.map((definition) => {
      const ability = definition.ability;
      const abilityModifier = modifiers[ability] ?? 0;
      const bonus = abilityModifier;

      return {
        definition,
        ability,
        abilityShortLabel: shortLabelByKey.get(ability) ?? ability,
        abilityModifier,
        bonus,
        formattedBonus: formatSigned(bonus),
        rollExpression: formatD20Roll(bonus),
      };
    });
  });

  protected readonly weaponSetPreviews = computed<WeaponSetPreview[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    const modifiers: AbilityModifiersMap = computeAbilityModifiers(current.stats);
    return evaluateAllWeaponSets(current.weaponSets, modifiers, this.weaponById).map((set) => ({
      setNumber: set.setNumber,
      attacks: set.attacks,
    }));
  });

  protected readonly activeWeaponSets = computed<WeaponSetPreview[]>(() =>
    this.weaponSetPreviews().filter((setPreview) => setPreview.attacks.length > 0),
  );

  protected readonly hasAnyWeapon = computed<boolean>(() => this.activeWeaponSets().length > 0);

  protected openCreateSkillModal(): void {
    this.skillModalState.set({ mode: 'create' });
  }

  protected openEditSkillModal(skill: SkillDefinition): void {
    if (!skill.isCustom) {
      return;
    }

    this.skillModalState.set({ mode: 'edit', skill });
  }

  protected closeSkillModal(): void {
    this.skillModalState.set(null);
  }

  protected onSkillSaved(skill: SkillDefinition): void {
    console.log('general tab onSkillSaved:', skill);
    const current = this.character();
    const modal = this.skillModalState();
    if (!current || !modal) {
      return;
    }

    if (modal.mode === 'create') {
      this.characterService.addCustomSkill(current.id, skill);
    } else {
      this.characterService.updateCustomSkill(current.id, skill);
    }

    this.closeSkillModal();
  }

  protected onSkillDeleted(skillId: string): void {
    const current = this.character();
    if (!current) {
      return;
    }

    this.characterService.removeCustomSkill(current.id, skillId);
    this.closeSkillModal();
  }

  protected onNotesInput(value: string): void {
    this.notes.set(value);
    this.scheduleNotesSave();
  }

  protected flushNotesSave(): void {
    this.clearPendingNotesSave();
    const targetId = this.syncedCharacterId ?? this.character()?.id ?? null;
    if (!targetId) {
      return;
    }

    this.characterService.updateCharacterNotes(targetId, this.notes());
  }

  protected formatModifier(value: number): string {
    return formatSigned(value);
  }

  protected toneTextClass(tone: DeltaTone): string {
    if (tone === 'positive') {
      return 'text-emerald-400';
    }
    if (tone === 'negative') {
      return 'text-rose-400';
    }
    return '';
  }

  protected toneCardBorderClass(tone: DeltaTone): string {
    if (tone === 'positive') {
      return 'border-emerald-500/50';
    }
    if (tone === 'negative') {
      return 'border-rose-500/50';
    }
    return '';
  }

  protected getAbilityTone(delta: number): DeltaTone {
    return getDeltaTone(delta);
  }

  protected getSkillTone(bonus: number): DeltaTone {
    return getDeltaTone(bonus);
  }

  private scheduleNotesSave(): void {
    this.clearPendingNotesSave();
    this.saveNotesTimeoutId = setTimeout(() => {
      this.flushNotesSave();
    }, NOTES_SAVE_DEBOUNCE_MS);
  }

  private clearPendingNotesSave(): void {
    if (this.saveNotesTimeoutId !== null) {
      clearTimeout(this.saveNotesTimeoutId);
      this.saveNotesTimeoutId = null;
    }
  }
}
