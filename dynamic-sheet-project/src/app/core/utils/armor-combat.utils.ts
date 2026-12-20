import { ArmorDefinition } from '../models/item.model';

export function computeArmorClass(
  armor: ArmorDefinition | null,
  dexModifier: number,
  shieldBonus = 0,
): number {
  if (!armor) {
    return 10 + dexModifier + shieldBonus;
  }

  if (armor.dexCap === null) {
    return armor.armorClassBase + dexModifier + shieldBonus;
  }

  const effectiveDex = Math.min(dexModifier, armor.dexCap);
  return armor.armorClassBase + effectiveDex + shieldBonus;
}
