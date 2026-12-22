import { isSameName, presetName } from './presets';
import type { Habit } from './storage';

/** Gösterilecek ad: hazır alışkanlığı izleyen kayıtta etkin dildeki ad, diğerlerinde kayıtlı ad. */
export function habitName(habit: Pick<Habit, 'name' | 'presetId'>): string {
  return (habit.presetId && presetName(habit.presetId)) || habit.name;
}

/**
 * Yazılan ad hâlâ hazır alışkanlığın adıysa (büyük harf, boşluk farkıyla) kimliği korur;
 * değiştirilmişse alışkanlık artık kendi adına sahiptir.
 */
export function resolvePresetId(
  presetId: string | undefined,
  typedName: string,
): string | undefined {
  const name = presetId ? presetName(presetId) : null;
  return presetId && name && isSameName(name, typedName) ? presetId : undefined;
}
