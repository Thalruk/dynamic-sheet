export enum AbilityKey {
  Strength = 'STRENGTH',
  Dexterity = 'DEXTERITY',
  Constitution = 'CONSTITUTION',
  Intelligence = 'INTELLIGENCE',
  Wisdom = 'WISDOM',
  Charisma = 'CHARISMA',
}

export type MartialAbilityKey = AbilityKey.Strength | AbilityKey.Dexterity;

export type AbilityModifiersMap = Record<AbilityKey, number>;
