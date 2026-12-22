import { isSameName, presetName, presetNames } from './presets';
import type { Habit } from './storage';

/** Gösterilecek ad: hazır alışkanlığı izleyen kayıtta etkin dildeki ad, diğerlerinde kayıtlı ad. */
export function habitName(habit: Pick<Habit, 'name' | 'presetId'>): string {
  return (habit.presetId && presetName(habit.presetId)) || habit.name;
}

/**
 * Yazılan ad hâlâ hazır alışkanlığın adıysa (büyük harf, boşluk farkıyla; hangi dilin adı olursa olsun) kimliği korur;
 * değiştirilmişse alışkanlık artık kendi adına sahiptir.
 */
export function resolvePresetId(
  presetId: string | undefined,
  typedName: string,
): string | undefined {
  if (!presetId) return undefined;
  return presetNames(presetId).some((name) => isSameName(name, typedName)) ? presetId : undefined;
}
