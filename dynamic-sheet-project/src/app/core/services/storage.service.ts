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
import { SkillDefinition } from '../models/skill.model';
import { CharacterService } from './character.service';

const CHARACTERS_STORAGE_KEY = 'dynamic_sheet.characters.v1';

const VALID_ABILITY_KEYS = new Set<string>(Object.values(AbilityKey));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeFiniteInt(value: unknown, fallback: number, min?: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) {
    return fallback;
  }

  const intVal = Math.trunc(num);
  return min !== undefined ? Math.max(min, intVal) : intVal;
}

function normalizeNullableString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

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

    const rawName = typeof item['name'] === 'string' ? item['name'].trim() : '';
    if (!rawName) {
      continue;
    }

    const rawAbility = item['ability'];
    const ability: AbilityKey =
      typeof rawAbility === 'string' && VALID_ABILITY_KEYS.has(rawAbility)
        ? (rawAbility as AbilityKey)
        : AbilityKey.Intelligence;

    const rawId = typeof item['id'] === 'string' ? item['id'].trim() : '';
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

export function normalizeCharacter(raw: unknown): Character | null {
  if (!isRecord(raw)) {
    return null;
  }

  const rawId = typeof raw['id'] === 'string' ? raw['id'].trim() : '';
  const id = rawId.length > 0 ? rawId : crypto.randomUUID();

  const rawName = typeof raw['name'] === 'string' ? raw['name'].trim() : '';
  const name = rawName.length > 0 ? rawName : 'Unnamed Character';

  const level = normalizeFiniteInt(raw['level'], 1, 1);
  const hitDice = normalizeFiniteInt(raw['hitDice'], 6, 4);
  const armorClass = normalizeFiniteInt(raw['armorClass'], 10, 1);
  const hitPoints = normalizeHitPoints(raw['hitPoints'], 10);
  const stats = normalizeStats(raw['stats']);
  const weaponSets = normalizeWeaponSets(raw['weaponSets']);
  const notes = typeof raw['notes'] === 'string' ? raw['notes'] : '';
  const customSkills = normalizeCustomSkills(raw['customSkills']);
  const armorId = normalizeNullableString(raw['armorId']);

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
  };
}

export function normalizeCharacters(raw: unknown): Character[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const normalized: Character[] = [];
  for (const item of raw) {
    const character = normalizeCharacter(item);
    if (character) {
      normalized.push(character);
    }
  }

  return normalized;
}

@Service()
export class StorageService {
  private readonly characterService = inject(CharacterService);
  private readonly isClearing = signal(false);

  constructor() {
    this.load();

    effect(() => {
      const characters = this.characterService.charactersList();
      if (this.isClearing()) {
        return;
      }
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
      const normalized = normalizeCharacters(parsed);
      this.characterService.setCharacters(normalized);
    } catch (error) {
      console.error('Failed to load characters from storage:', error);
    }
  }

  public clearAllData(): void {
    this.isClearing.set(true);
    try {
      this.characterService.setCharacters([]);
      this.characterService.selectCharacter(null);
      localStorage.removeItem(CHARACTERS_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear storage data:', error);
    } finally {
      this.isClearing.set(false);
    }
  }
}
