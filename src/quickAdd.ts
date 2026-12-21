import type { Habit } from './storage';
import { getTemplate, type Details, type TemplateId } from './templates';

const round = (value: number) => Math.round(value * 100) / 100;

/** Günün toplamının tek sayı olarak girildiği alan; toplam listeden hesaplanıyorsa null */
export function getAmountKey(template: TemplateId): string | null {
  const field = getTemplate(template).fields.find((item) => item.kind === 'number' && item.primary);
  return field?.key ?? null;
}

/** Adım seçilmediyse kullanılan değer. Bardak gün içinde tek tek birikir; 0: düğme yok. */
export function getDefaultStep(unit: string): number {
  return unit === 'bardak' ? 1 : 0;
}

/** Karttaki "+" düğmesinin ekleyeceği miktar; düğme gösterilmeyecekse null */
export function getQuickStep(habit: Habit, day: string): number | null {
  const template = habit.details?.[day]?.template ?? habit.template;
  if (habit.skipAmount || !getAmountKey(template)) return null;
  return (habit.quickAdd ?? getDefaultStep(habit.unit)) || null;
}

/** Günün miktarına ekler; girilmiş diğer detaylar korunur. */
export function addAmount(
  habit: Habit,
  day: string,
  step: number,
): { amount: number; details?: Details } {
  const amount = round((habit.done[day] ?? 0) + step);
  const details = habit.details?.[day];
  const key = details && getAmountKey(details.template);
  if (!details || !key) return { amount };
  return { amount, details: { ...details, values: { ...details.values, [key]: amount } } };
}
