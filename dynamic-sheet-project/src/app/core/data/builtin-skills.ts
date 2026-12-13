import { AbilityKey } from '../models/ability.model';
import { SkillDefinition } from '../models/skill.model';

export const BUILTIN_SKILLS: readonly SkillDefinition[] = [
  { id: 'athletics', name: 'Athletics', ability: AbilityKey.Strength },
  { id: 'acrobatics', name: 'Acrobatics', ability: AbilityKey.Dexterity },
  { id: 'sleight-of-hand', name: 'Sleight of Hand', ability: AbilityKey.Dexterity },
  { id: 'stealth', name: 'Stealth', ability: AbilityKey.Dexterity },
  { id: 'arcana', name: 'Arcana', ability: AbilityKey.Intelligence },
  { id: 'history', name: 'History', ability: AbilityKey.Intelligence },
  { id: 'investigation', name: 'Investigation', ability: AbilityKey.Intelligence },
  { id: 'nature', name: 'Nature', ability: AbilityKey.Intelligence },
  { id: 'religion', name: 'Religion', ability: AbilityKey.Intelligence },
  { id: 'animal-handling', name: 'Animal Handling', ability: AbilityKey.Wisdom },
  { id: 'insight', name: 'Insight', ability: AbilityKey.Wisdom },
  { id: 'medicine', name: 'Medicine', ability: AbilityKey.Wisdom },
  { id: 'perception', name: 'Perception', ability: AbilityKey.Wisdom },
  { id: 'survival', name: 'Survival', ability: AbilityKey.Wisdom },
  { id: 'deception', name: 'Deception', ability: AbilityKey.Charisma },
  { id: 'intimidation', name: 'Intimidation', ability: AbilityKey.Charisma },
  { id: 'performance', name: 'Performance', ability: AbilityKey.Charisma },
  { id: 'persuasion', name: 'Persuasion', ability: AbilityKey.Charisma },
];
