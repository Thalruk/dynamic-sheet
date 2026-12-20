import { Component, computed, effect, inject, OnDestroy, signal } from '@angular/core';
import { BUILTIN_SKILLS } from '../../../../core/data/builtin-skills';
import { AbilityKey, AbilityModifiersMap } from '../../../../core/models/ability.model';
import { ABILITY_FIELDS } from '../../../../core/models/character.model';
import { ActiveEffectInstance } from '../../../../core/models/effect.model';
import { EvaluatedSkill, SkillDefinition } from '../../../../core/models/skill.model';
import { CharacterService, WeaponSetNumber } from '../../../../core/services/character.service';
import { computeArmorClass } from '../../../../core/utils/armor-combat.utils';
import {
  buildAbilityScoreCalculation,
  buildSavingThrowRoll,
  BreakdownEntry,
  CalculatedRoll,
  CalculatedScore,
  formatD20Roll,
  formatSigned,
  getAbilityModifier,
} from '../../../../core/utils/character-roll.utils';
import {
  AggregatedEffects,
  aggregateActiveEffects,
  buildCombinedRollExpression,
  EffectFormulaEntry,
  formatSignedFlat,
  parseFormulaToken,
} from '../../../../core/utils/effect-combat.utils';
import {
  BUILTIN_WEAPON_BY_ID,
  findBuiltinArmor,
} from '../../../../core/utils/equipment-lookup.utils';
import {
  EvaluatedWeaponAttack,
  evaluateAllWeaponSets,
} from '../../../../core/utils/weapon-combat.utils';
import { SkillModal } from '../skill-modal/skill-modal';
import { OverlayTooltipDirective } from '../../../../core/directives/overlay-tooltip.directive';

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
  savingThrowTotal: number;
  savingThrowFormatted: string;
  savingThrowRollWithEffects: string;
  savingThrowTone: DeltaTone;
}

interface WeaponSetPreview {
  setNumber: WeaponSetNumber;
  attacks: EvaluatedWeaponAttack[];
}

interface EvaluatedSkillView extends EvaluatedSkill {
  readonly totalBonus: number;
  readonly formattedTotalBonus: string;
  readonly rollWithEffects: string;
}

interface ArmorClassBreakdown {
  readonly baseArmorLabel: string;
  readonly baseArmorValue: number;
  readonly dexMod: number;
  readonly effects: readonly { label: string; value: number }[];
  readonly total: number;
}

interface EffectSummarySegment {
  readonly text: string;
  readonly tone: DeltaTone;
}

const NOTES_SAVE_DEBOUNCE_MS = 500;
const ABILITY_SHORT_LABEL_BY_KEY = new Map(
  ABILITY_FIELDS.map((field) => [field.key, field.shortLabel]),
);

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
  imports: [SkillModal, OverlayTooltipDirective],
  templateUrl: './general-tab.html',
})
export class GeneralTab implements OnDestroy {
  protected readonly characterService = inject(CharacterService);
  protected readonly character = this.characterService.activeCharacter;
  protected readonly notes = signal('');
  protected readonly skillModalState = signal<SkillModalState>(null);

  private syncedCharacterId: string | null = null;
  private saveNotesTimeoutId: ReturnType<typeof setTimeout> | null = null;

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

  protected readonly equippedArmor = computed(() => findBuiltinArmor(this.character()?.armorId));

  protected readonly activeEffects = computed<readonly ActiveEffectInstance[]>(
    () => this.character()?.activeEffects ?? [],
  );

  protected readonly aggregatedEffects = computed<AggregatedEffects>(() =>
    aggregateActiveEffects(this.activeEffects()),
  );

  private readonly effectiveAbilityModifiers = computed<AbilityModifiersMap | null>(() => {
    const current = this.character();
    if (!current) {
      return null;
    }

    const bonuses = this.aggregatedEffects().abilityBonuses;
    const modifiers = {} as AbilityModifiersMap;

    for (const field of ABILITY_FIELDS) {
      const base = current.stats[field.key] ?? 10;
      const bonus = bonuses[field.key] ?? 0;
      modifiers[field.key] = getAbilityModifier(base + bonus);
    }

    return modifiers;
  });

  protected readonly armorClassBreakdown = computed<ArmorClassBreakdown>(() => {
    const current = this.character();
    const armor = this.equippedArmor();
    const effects = this.aggregatedEffects();
    const modifiers = this.effectiveAbilityModifiers();

    if (!current || !modifiers) {
      return {
        baseArmorLabel: 'Unarmored',
        baseArmorValue: 10,
        dexMod: 0,
        effects: [],
        total: 10,
      };
    }

    const dexMod = modifiers[AbilityKey.Dexterity] ?? 0;
    const armorAc = computeArmorClass(armor, dexMod);

    return {
      baseArmorLabel: armor ? armor.name : 'Unarmored',
      baseArmorValue: armorAc,
      dexMod,
      effects: effects.acBreakdown,
      total: armorAc + effects.acBonus,
    };
  });

  protected readonly computedArmorClass = computed<number>(() => this.armorClassBreakdown().total);

  protected readonly abilities = computed<AbilityRow[]>(() => {
    const current = this.character();
    if (!current) {
      return [];
    }

    const effects = this.aggregatedEffects();
    const saveBucket = effects.save;

    return ABILITY_FIELDS.map(({ key, label, shortLabel }) => {
      const baseScore = current.stats[key];
      const extraEntries: BreakdownEntry[] = (effects.abilityBonusBreakdowns[key] ?? []).map(
        (entry) => ({
          label: entry.label,
          value: entry.value,
          kind: entry.value >= 0 ? 'bonus' : 'penalty',
        }),
      );
      const scoreCalc = buildAbilityScoreCalculation(baseScore, extraEntries);

      const modifier = getAbilityModifier(scoreCalc.total);
      const baseModifier = getAbilityModifier(baseScore);
      const modifierTone = getDeltaTone(modifier - baseModifier);

      const savingThrow = buildSavingThrowRoll(label, modifier, []);
      const savingThrowTotal = savingThrow.total + saveBucket.flatBonus;
      const savingThrowRollWithEffects = buildCombinedRollExpression(savingThrow.total, saveBucket);
      const savingThrowTone = getDeltaTone(savingThrowTotal - baseModifier);

      return {
        key,
        label,
        shortLabel,
        scoreCalc,
        modifier,
        modifierTone,
        savingThrow,
        savingThrowTotal,
        savingThrowFormatted: formatSigned(savingThrowTotal),
        savingThrowRollWithEffects,
        savingThrowTone,
      };
    });
  });

  protected readonly skills = computed<EvaluatedSkillView[]>(() => {
    const current = this.character();
    const modifiers = this.effectiveAbilityModifiers();
    if (!current || !modifiers) {
      return [];
    }

    const skillBucket = this.aggregatedEffects().skill;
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
      const totalBonus = bonus + skillBucket.flatBonus;
      const rollExpression = formatD20Roll(bonus);

      return {
        definition,
        ability,
        abilityShortLabel: shortLabelByKey.get(ability) ?? ability,
        abilityModifier,
        bonus,
        formattedBonus: formatSigned(bonus),
        rollExpression,
        totalBonus,
        formattedTotalBonus: formatSigned(totalBonus),
        rollWithEffects: buildCombinedRollExpression(bonus, skillBucket),
      };
    });
  });

  protected readonly weaponSetPreviews = computed<WeaponSetPreview[]>(() => {
    const current = this.character();
    const modifiers = this.effectiveAbilityModifiers();
    if (!current || !modifiers) {
      return [];
    }

    return evaluateAllWeaponSets(current.weaponSets, modifiers, BUILTIN_WEAPON_BY_ID).map(
      (set) => ({
        setNumber: set.setNumber,
        attacks: set.attacks,
      }),
    );
  });

  protected readonly activeWeaponSets = computed<WeaponSetPreview[]>(() =>
    this.weaponSetPreviews().filter((setPreview) => setPreview.attacks.length > 0),
  );

  protected readonly hasAnyWeapon = computed<boolean>(() => this.activeWeaponSets().length > 0);

  protected readonly attackEffectBucket = computed(() => this.aggregatedEffects().attack);
  protected readonly saveEffectBucket = computed(() => this.aggregatedEffects().save);
  protected readonly skillEffectBucket = computed(() => this.aggregatedEffects().skill);

  protected readonly attackEffectEntries = computed<readonly EffectFormulaEntry[]>(
    () => this.attackEffectBucket().entries,
  );

  protected readonly saveEffectEntries = computed<readonly EffectFormulaEntry[]>(
    () => this.saveEffectBucket().entries,
  );

  protected readonly skillEffectEntries = computed<readonly EffectFormulaEntry[]>(
    () => this.skillEffectBucket().entries,
  );

  protected formatAttackRoll(baseRollExpression: string): string {
    const bucket = this.attackEffectBucket();
    if (bucket.flatBonus === 0 && bucket.diceFormulas.length === 0) {
      return baseRollExpression;
    }

    const match = /^1d20(?:\s*([+-])\s*(\d+))?$/i.exec(baseRollExpression.trim());
    const baseFlat = match ? (match[1] === '-' ? -1 : 1) * Number(match[2] ?? 0) : 0;

    if (!match) {
      const extra = bucket.entries.map((e) => e.formula).join(' ');
      return extra ? `${baseRollExpression} ${extra}` : baseRollExpression;
    }

    return buildCombinedRollExpression(baseFlat, bucket);
  }

  protected formatFlatBonus(value: number): string {
    return formatSignedFlat(value);
  }

  protected formatEffectSegments(instance: ActiveEffectInstance): EffectSummarySegment[] {
    const segments: EffectSummarySegment[] = [];
    const m = instance.snapshot.modifiers;

    if (m.acBonus !== undefined && m.acBonus !== 0) {
      segments.push({
        text: `AC ${formatSignedFlat(m.acBonus)}`,
        tone: getDeltaTone(m.acBonus),
      });
    }

    if (m.abilityBonuses) {
      for (const [key, val] of Object.entries(m.abilityBonuses)) {
        if (typeof val === 'number' && val !== 0) {
          const shortLabel =
            ABILITY_SHORT_LABEL_BY_KEY.get(key as keyof typeof m.abilityBonuses) ?? key;
          segments.push({
            text: `${shortLabel} ${formatSignedFlat(val)}`,
            tone: getDeltaTone(val),
          });
        }
      }
    }

    const formulaSpecs: readonly { prefix: string; raw?: string }[] = [
      { prefix: 'ATK', raw: m.attackBonusFormula },
      { prefix: 'SAVE', raw: m.saveBonusFormula },
      { prefix: 'SKILL', raw: m.skillBonusFormula },
    ];

    for (const spec of formulaSpecs) {
      if (!spec.raw?.trim()) {
        continue;
      }
      const parsed = parseFormulaToken(spec.raw);
      if (parsed.normalizedToken) {
        segments.push({
          text: `${spec.prefix} ${parsed.normalizedToken}`,
          tone: parsed.tone,
        });
      }
    }

    return segments.length > 0 ? segments : [{ text: 'No modifiers', tone: 'neutral' }];
  }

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
