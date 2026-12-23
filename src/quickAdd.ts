import { getAmount, getTarget, type DayRecord } from './records';
import type { Habit } from './storage';
import { getTemplate, isCalculated, isPrimary, type Details, type TemplateId } from './templates';
import { unitId } from './units';

const round = (value: number) => Math.round(value * 100) / 100;

/** Günün toplamının tek sayı olarak girildiği alan; toplam listeden hesaplanıyorsa null */
export function getAmountKey(id: TemplateId, unit: string): string | null {
  const template = getTemplate(id);
  const field = template.fields.find((item) => isPrimary(template, item, unit));
  return field?.key ?? null;
}

/** Günün toplamı başka alanlardan mı geliyor? Örn. yatış ve kalkış saatinden uyku süresi */
function hasCalculated(details: Details | undefined): boolean {
  return (
    !!details &&
    getTemplate(details.template).fields.some((field) => isCalculated(field, details.values))
  );
}

/** Adım seçilmediyse kullanılan değer. Bardak gün içinde tek tek birikir; 0: düğme yok. */
export function getDefaultStep(unit: string): number {
  return unitId(unit) === 'glass' ? 1 : 0;
}

/** Karttaki "+" düğmesinin ekleyeceği miktar; günlük hedef yoksa ya da düğme kapalıysa null */
export function getQuickStep(habit: Habit, day: string): number | null {
  const template = habit.details?.[day]?.template ?? habit.template;
  if (hasCalculated(habit.details?.[day]) || !getTarget(habit, day) || !getAmountKey(template, habit.unit)) return null;
  return (habit.quickAdd ?? getDefaultStep(habit.unit)) || null;
}

/** Günün miktarına ekler; girilmiş diğer detaylar korunur. */
export function addAmount(habit: Habit, day: string, step: number): DayRecord {
  const amount = round(getAmount(habit, day) + step);
  const details = habit.details?.[day];
  const key = details && getAmountKey(details.template, habit.unit);
  if (!details || !key) return { amount };
  return { amount, details: { ...details, values: { ...details.values, [key]: amount } } };
}

/** Günü elle tikler: miktarı günlük hedefe tamamlar, hedef yoksa miktarı değiştirmez. */
export function completeDay(habit: Habit, day: string): DayRecord {
  if (habit.skipAmount) return { amount: 1 };
  const amount = getAmount(habit, day);
  const details = habit.details?.[day];
  const missing = (getTarget(habit, day) ?? 0) - amount;
  // Hesaplanan toplam (örn. setler, uyku saatleri) tamamlanamaz; girilen kadarıyla yapıldı sayılır.
  const fixed =
    hasCalculated(details) || !getAmountKey(details?.template ?? habit.template, habit.unit);
  if (missing <= 0 || fixed) {
    return { amount, details, complete: true };
  }
  return addAmount(habit, day, missing);
}
