import { Character } from '../models/character.model';
import { normalizeCharacter, normalizeCharacters } from '../services/storage.service';
import { isRecord } from './record-normalization.utils';

export const MAX_JSON_INPUT_CHARS = 2_000_000;
export const MAX_BACKUP_CHARACTERS = 500;

export interface JsonParseOutcome<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: string;
}

export interface FullBackupPayload {
  readonly version: 1;
  readonly exportedAt: string;
  readonly characters: Character[];
}

function parseJsonText(rawText: string): JsonParseOutcome<unknown> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'JSON input is empty.' };
  }

  if (trimmed.length > MAX_JSON_INPUT_CHARS) {
    return { ok: false, error: 'JSON payload exceeds the maximum allowed size.' };
  }

  try {
    return { ok: true, data: JSON.parse(trimmed) };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
}

export function parseSingleCharacterJson(
  rawText: string,
  options?: { readonly regenerateId?: boolean },
): JsonParseOutcome<Character> {
  const parsedOutcome = parseJsonText(rawText);
  if (!parsedOutcome.ok) {
    return { ok: false, error: parsedOutcome.error };
  }

  const parsed = parsedOutcome.data;
  const candidate = isRecord(parsed) && 'character' in parsed ? parsed['character'] : parsed;
  const normalized = normalizeCharacter(candidate);

  if (!normalized) {
    return { ok: false, error: 'JSON does not contain a valid character object.' };
  }

  const regenerateId = options?.regenerateId ?? true;

  return {
    ok: true,
    data: {
      ...normalized,
      id: regenerateId ? crypto.randomUUID() : normalized.id || crypto.randomUUID(),
    },
  };
}

export function parseCharactersBackupJson(rawText: string): JsonParseOutcome<Character[]> {
  const parsedOutcome = parseJsonText(rawText);
  if (!parsedOutcome.ok) {
    return { ok: false, error: parsedOutcome.error };
  }

  const parsed = parsedOutcome.data;
  const candidateArray = isRecord(parsed) && 'characters' in parsed ? parsed['characters'] : parsed;

  if (!Array.isArray(candidateArray)) {
    return {
      ok: false,
      error: 'Expected a JSON array of characters or a backup object with "characters".',
    };
  }

  if (candidateArray.length > MAX_BACKUP_CHARACTERS) {
    return {
      ok: false,
      error: `Backup exceeds the maximum limit of ${MAX_BACKUP_CHARACTERS} characters.`,
    };
  }

  const seenIds = new Set<string>();
  const normalized = normalizeCharacters(candidateArray).map((character) => {
    const baseId = character.id?.trim() || crypto.randomUUID();
    const uniqueId = seenIds.has(baseId) ? crypto.randomUUID() : baseId;
    seenIds.add(uniqueId);

    return {
      ...character,
      id: uniqueId,
    };
  });

  return { ok: true, data: normalized };
}

export function serializeCharacterJson(character: Character): string {
  return JSON.stringify(character, null, 2);
}

export function serializeCharactersBackupJson(characters: Character[]): string {
  const payload: FullBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    characters,
  };

  return JSON.stringify(payload, null, 2);
}

export function downloadJsonFile(filename: string, jsonContent: string): void {
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }
}
