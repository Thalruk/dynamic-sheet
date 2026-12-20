import { effect, inject, Service, signal } from '@angular/core';
import { AbilityKey } from '../models/ability.model';
import {
  ABILITY_FIELDS,
  Character,
  CharacterStats,
  CharacterWeaponSets,
  createDefaultStats,
  createEmptyWeaponSets,
  HitPoints,
  WeaponSetSlots,
} from '../models/character.model';
import { ActiveEffectInstance } from '../models/effect.model';
import { SkillDefinition } from '../models/skill.model';
import {
  isRecord,
  normalizeEffectModifiers,
  normalizeFiniteInt,
  normalizeNullableString,
  normalizeOptionalString,
} from '../utils/record-normalization.utils';
import { CharacterService } from './character.service';
import { EffectsCatalogService } from './effects-catalog.service';

const CHARACTERS_STORAGE_KEY = 'dynamic_sheet.characters.v1';
const VALID_ABILITY_KEYS = new Set<string>(Object.values(AbilityKey));

function normalizeHitPoints(raw: unknown, fallbackMaxHp = 10): HitPoints {
  const record = isRecord(raw) ? raw : {};
  const maximum = normalizeFiniteInt(record['maximum'], fallbackMaxHp, 1);
  const current = normalizeFiniteInt(record['current'], maximum, 0);
  const temporary = normalizeFiniteInt(record['temporary'], 0, 0);

  return {
    maximum,
    current,
    temporary,
  };
}

function normalizeStats(raw: unknown): CharacterStats {
  const defaults = createDefaultStats(10);
  if (!isRecord(raw)) {
    return defaults;
  }

  const nextStats: CharacterStats = { ...defaults };
  for (const field of ABILITY_FIELDS) {
    const key: AbilityKey = field.key;
    nextStats[key] = normalizeFiniteInt(raw[key], defaults[key], 1);
  }

  return nextStats;
}

function normalizeWeaponSlots(raw: unknown): WeaponSetSlots {
  const record = isRecord(raw) ? raw : {};
  return {
    leftHandWeaponId: normalizeNullableString(record['leftHandWeaponId']),
    rightHandWeaponId: normalizeNullableString(record['rightHandWeaponId']),
  };
}

function normalizeWeaponSets(raw: unknown): CharacterWeaponSets {
  const empty = createEmptyWeaponSets();
  if (!isRecord(raw)) {
    return empty;
  }

  return {
    set1: normalizeWeaponSlots(raw['set1']),
    set2: normalizeWeaponSlots(raw['set2']),
  };
}

function normalizeCustomSkills(raw: unknown): SkillDefinition[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const result: SkillDefinition[] = [];
  const seenIds = new Set<string>();

  for (const item of raw) {
    if (!isRecord(item)) {
      continue;
    }

    const rawName = normalizeOptionalString(item['name']) ?? '';
    if (!rawName) {
      continue;
    }

    const rawAbility = item['ability'];
    const ability: AbilityKey =
      typeof rawAbility === 'string' && VALID_ABILITY_KEYS.has(rawAbility)
        ? (rawAbility as AbilityKey)
        : AbilityKey.Intelligence;

    const rawId = normalizeOptionalString(item['id']) ?? '';
    const id = rawId && !seenIds.has(rawId) ? rawId : crypto.randomUUID();
    seenIds.add(id);

    result.push({
      id,
      name: rawName,
      ability,
      isCustom: true,
    });
  }

  return result;
}

function normalizeActiveEffects(
  raw: unknown,
  resolveCatalogEffect: (id: string) => ActiveEffectInstance['snapshot'] | null,
): ActiveEffectInstance[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const result: ActiveEffectInstance[] = [];
  const seenInstanceIds = new Set<string>();

  for (const item of raw) {
    if (!isRecord(item)) {
      continue;
    }

    const rawInstanceId = normalizeOptionalString(item['instanceId']) ?? '';
    const instanceId =
      rawInstanceId && !seenInstanceIds.has(rawInstanceId) ? rawInstanceId : crypto.randomUUID();
    seenInstanceIds.add(instanceId);

    const rawEffectId = normalizeOptionalString(item['effectId']) ?? '';
    const rawSnapshot = isRecord(item['snapshot']) ? item['snapshot'] : null;

    const catalogMatch = rawEffectId ? resolveCatalogEffect(rawEffectId) : null;
    if (catalogMatch) {
      result.push({
        instanceId,
        effectId: catalogMatch.id,
        snapshot: catalogMatch,
      });
      continue;
    }

    if (rawSnapshot) {
      const snapName = normalizeOptionalString(rawSnapshot['name']) ?? '';
      if (!snapName) {
        continue;
      }

      const isCustom = Boolean(rawSnapshot['isCustom']);
      const effectId =
        rawEffectId || normalizeOptionalString(rawSnapshot['id']) || crypto.randomUUID();
      const overridesId = normalizeOptionalString(rawSnapshot['overridesId']);

      result.push({
        instanceId,
        effectId,
        snapshot: {
          id: effectId,
          name: snapName,
          source: isCustom ? 'custom' : 'builtin',
          isCustom,
          ...(overridesId ? { overridesId } : {}),
          modifiers: normalizeEffectModifiers(rawSnapshot['modifiers']),
        },
      });
    }
  }

  return result;
}

export function normalizeCharacter(
  raw: unknown,
  resolveCatalogEffect: (id: string) => ActiveEffectInstance['snapshot'] | null = () => null,
): Character | null {
  if (!isRecord(raw)) {
    return null;
  }

  const id = normalizeOptionalString(raw['id']) ?? crypto.randomUUID();
  const name = normalizeOptionalString(raw['name']) ?? 'Unnamed Character';

  const level = normalizeFiniteInt(raw['level'], 1, 1);
  const hitDice = normalizeFiniteInt(raw['hitDice'], 6, 4);
  const armorClass = normalizeFiniteInt(raw['armorClass'], 10, 1);
  const hitPoints = normalizeHitPoints(raw['hitPoints'], 10);
  const stats = normalizeStats(raw['stats']);
  const weaponSets = normalizeWeaponSets(raw['weaponSets']);
  const notes = typeof raw['notes'] === 'string' ? raw['notes'] : '';
  const customSkills = normalizeCustomSkills(raw['customSkills']);
  const armorId = normalizeNullableString(raw['armorId']);
  const activeEffects = normalizeActiveEffects(raw['activeEffects'], resolveCatalogEffect);

  return {
    id,
    name,
    level,
    hitDice,
    hitPoints,
    armorClass,
    stats,
    weaponSets,
    armorId,
    notes,
    customSkills,
    activeEffects,
  };
}

export function normalizeCharacters(
  raw: unknown,
  resolveCatalogEffect: (id: string) => ActiveEffectInstance['snapshot'] | null = () => null,
): Character[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const normalized: Character[] = [];
  for (const item of raw) {
    const character = normalizeCharacter(item, resolveCatalogEffect);
    if (character) {
      normalized.push(character);
    }
  }

  return normalized;
}

@Service()
export class StorageService {
  private readonly characterService = inject(CharacterService);
  private readonly effectsCatalogService = inject(EffectsCatalogService);
  private readonly syncEnabled = signal(true);

  constructor() {
    this.load();

    effect(() => {
      if (!this.syncEnabled()) {
        return;
      }
      const characters = this.characterService.charactersList();
      this.save(characters);
    });
  }

  public save(characters: Character[]): void {
    try {
      localStorage.setItem(CHARACTERS_STORAGE_KEY, JSON.stringify(characters));
    } catch (error) {
      console.error('Failed to save characters to storage:', error);
    }
  }

  public load(): void {
    try {
      const raw = localStorage.getItem(CHARACTERS_STORAGE_KEY);
      if (!raw) {
        return;
      }

      const parsed: unknown = JSON.parse(raw);
      const normalized = normalizeCharacters(parsed, (id) =>
        this.effectsCatalogService.findCatalogEffectById(id),
      );
      this.characterService.setCharacters(normalized);
    } catch (error) {
      console.error('Failed to load characters from storage:', error);
    }
  }

  public clearAllData(): void {
    this.syncEnabled.set(false);
    try {
      this.characterService.setCharacters([]);
      this.characterService.selectCharacter(null);
      this.effectsCatalogService.clearCustomEffects();
      localStorage.removeItem(CHARACTERS_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear storage data:', error);
    } finally {
      this.syncEnabled.set(true);
    }
  }
}
