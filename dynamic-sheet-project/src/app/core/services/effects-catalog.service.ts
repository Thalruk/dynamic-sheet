import { computed, effect, Service, signal, WritableSignal } from '@angular/core';
import { BUILTIN_EFFECTS } from '../data/builtin-effects';
import { EffectDefinition } from '../models/effect.model';
import {
  isRecord,
  normalizeEffectModifiers,
  normalizeOptionalString,
} from '../utils/record-normalization.utils';

const EFFECTS_CATALOG_STORAGE_KEY = 'dynamic_sheet.effects_catalog.v1';

const BUILTIN_EFFECT_BY_ID = new Map<string, EffectDefinition>(
  BUILTIN_EFFECTS.map((item) => [item.id, item]),
);

export function normalizeCustomEffectsCatalog(raw: unknown): EffectDefinition[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const result: EffectDefinition[] = [];
  const seenIds = new Set<string>();

  for (const item of raw) {
    if (!isRecord(item)) {
      continue;
    }

    const name = normalizeOptionalString(item['name']);
    if (!name) {
      continue;
    }

    const rawId = normalizeOptionalString(item['id']);
    const id = rawId && !seenIds.has(rawId) ? rawId : crypto.randomUUID();
    seenIds.add(id);

    const candidateOverrideId = normalizeOptionalString(item['overridesId']);
    const overridesId =
      candidateOverrideId && BUILTIN_EFFECT_BY_ID.has(candidateOverrideId)
        ? candidateOverrideId
        : undefined;

    result.push({
      id,
      name,
      source: 'custom',
      isCustom: true,
      ...(overridesId ? { overridesId } : {}),
      modifiers: normalizeEffectModifiers(item['modifiers']),
    });
  }

  return result;
}

@Service()
export class EffectsCatalogService {
  private readonly customEffectsSignal: WritableSignal<EffectDefinition[]> = signal(
    this.loadFromStorage(),
  );

  public readonly customEffects = this.customEffectsSignal.asReadonly();

  public readonly catalogEffects = computed<EffectDefinition[]>(() => {
    const customs = this.customEffectsSignal();
    const overriddenBuiltinIds = new Set(
      customs.map((item) => item.overridesId).filter((id): id is string => Boolean(id)),
    );

    const builtins = BUILTIN_EFFECTS.filter((item) => !overriddenBuiltinIds.has(item.id));
    return [...customs, ...builtins].sort((a, b) => a.name.localeCompare(b.name));
  });

  constructor() {
    effect(() => {
      this.saveToStorage(this.customEffectsSignal());
    });
  }

  public getBuiltinById(id: string): EffectDefinition | null {
    return BUILTIN_EFFECT_BY_ID.get(id) ?? null;
  }

  public findCatalogEffectById(id: string): EffectDefinition | null {
    const custom = this.customEffectsSignal().find((item) => item.id === id);
    if (custom) {
      return custom;
    }
    return BUILTIN_EFFECT_BY_ID.get(id) ?? null;
  }

  public upsertCustomEffect(effectDef: EffectDefinition): EffectDefinition {
    const validOverridesId =
      effectDef.overridesId && BUILTIN_EFFECT_BY_ID.has(effectDef.overridesId)
        ? effectDef.overridesId
        : undefined;

    const normalized: EffectDefinition = {
      ...effectDef,
      source: 'custom',
      isCustom: true,
      ...(validOverridesId ? { overridesId: validOverridesId } : { overridesId: undefined }),
    };

    this.customEffectsSignal.update((current) => {
      const exists = current.some((item) => item.id === normalized.id);
      return exists
        ? current.map((item) => (item.id === normalized.id ? normalized : item))
        : [...current, normalized];
    });

    return normalized;
  }

  public removeCustomEffect(effectId: string): {
    removed: EffectDefinition | null;
    restoredBuiltin: EffectDefinition | null;
  } {
    const current = this.customEffectsSignal();
    const removed = current.find((item) => item.id === effectId) ?? null;
    if (!removed) {
      return { removed: null, restoredBuiltin: null };
    }

    this.customEffectsSignal.set(current.filter((item) => item.id !== effectId));

    const restoredBuiltin = removed.overridesId
      ? (BUILTIN_EFFECT_BY_ID.get(removed.overridesId) ?? null)
      : null;

    return { removed, restoredBuiltin };
  }

  public clearCustomEffects(): void {
    this.customEffectsSignal.set([]);
  }

  private loadFromStorage(): EffectDefinition[] {
    try {
      const raw = localStorage.getItem(EFFECTS_CATALOG_STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      return normalizeCustomEffectsCatalog(parsed);
    } catch (error) {
      console.error('Failed to load effects catalog from storage:', error);
      return [];
    }
  }

  private saveToStorage(effects: EffectDefinition[]): void {
    try {
      localStorage.setItem(EFFECTS_CATALOG_STORAGE_KEY, JSON.stringify(effects));
    } catch (error) {
      console.error('Failed to save effects catalog to storage:', error);
    }
  }
}
