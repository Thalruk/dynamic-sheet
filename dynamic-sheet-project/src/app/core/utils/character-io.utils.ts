import { Character } from '../models/character.model';
import { normalizeCharacter, normalizeCharacters } from '../services/storage.service';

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

export function parseSingleCharacterJson(rawText: string): JsonParseOutcome<Character> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'JSON input is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  let candidate: unknown = parsed;
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    !Array.isArray(parsed) &&
    'character' in parsed
  ) {
    candidate = (parsed as { character: unknown }).character;
  }

  const normalized = normalizeCharacter(candidate);
  if (!normalized) {
    return { ok: false, error: 'JSON does not contain a valid character object.' };
  }

  return {
    ok: true,
    data: {
      ...normalized,
      id: crypto.randomUUID(),
    },
  };
}

export function parseCharactersBackupJson(rawText: string): JsonParseOutcome<Character[]> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'JSON input is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  let candidateArray: unknown = parsed;
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    !Array.isArray(parsed) &&
    'characters' in parsed
  ) {
    candidateArray = (parsed as { characters: unknown }).characters;
  }

  if (!Array.isArray(candidateArray)) {
    return {
      ok: false,
      error: 'Expected a JSON array of characters or a backup object with "characters".',
    };
  }

  const normalized = normalizeCharacters(candidateArray).map((char) => ({
    ...char,
    id: char.id || crypto.randomUUID(),
  }));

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
  anchor.click();
  URL.revokeObjectURL(url);
}
