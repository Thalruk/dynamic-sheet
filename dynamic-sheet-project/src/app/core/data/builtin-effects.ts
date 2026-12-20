import { EffectDefinition } from '../models/effect.model';

export const BUILTIN_EFFECTS: readonly EffectDefinition[] = [
  {
    id: 'bless',
    name: 'Bless',
    source: 'builtin',
    isCustom: false,
    modifiers: {
      attackBonusFormula: '1d4',
      saveBonusFormula: '1d4',
    },
  },
  {
    id: 'bane',
    name: 'Bane',
    source: 'builtin',
    isCustom: false,
    modifiers: {
      attackBonusFormula: '-1d4',
      saveBonusFormula: '-1d4',
    },
  },
  {
    id: 'shield-of-faith',
    name: 'Shield of Faith',
    source: 'builtin',
    isCustom: false,
    modifiers: {
      acBonus: 2,
    },
  },
  {
    id: 'guidance',
    name: 'Guidance',
    source: 'builtin',
    isCustom: false,
    modifiers: {
      skillBonusFormula: '1d4',
    },
  },
];
