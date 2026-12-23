import { formatAmount } from './amount';
import {
  addDays,
  dayNumber,
  formatLong,
  formatMonthYear,
  formatShort,
  isDone,
  monthNames,
  weekdayLabels,
  weekStart,
} from './dates';
import { t, tp } from './i18n';
import { dailyTargetOn, getWeekTarget, goalOn, isExpected } from './goals';
import { firstDay, lastDay, monthRange } from './stats';
import type { Habit } from './storage';
import { unitLabel } from './units';

/** Gün → değer */
export type Series = Record<string, number>;

/** Grafikte tek çubuğa düşen gün aralığı */
export type Bucket = {
  start: string;
  end: string;
  /** Eksen yazısı; yer açmak için boş olabilir. */
  axis: string;
  /** Çubuk seçilince yazan tam ad */
  name: string;
};

export type Bar = { axis: string; name: string; value: number };

export const round = (value: number) => Math.round(value * 100) / 100;

/** Ayda her gün, yılda her ay bir çubuktur. month: 0-11, yıl için null */
export function getBuckets(year: number, month: number | null): Bucket[] {
  if (month === null) {
    return monthNames().map((name, i) => {
      const [start, end] = monthRange(year, i);
      return { start, end, axis: name.slice(0, 3), name: formatMonthYear(i, year) };
    });
  }
  const [start, end] = monthRange(year, month);
  const buckets: Bucket[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    const number = dayNumber(day);
    const axis = number % 7 === 1 ? String(number) : '';
    buckets.push({ start: day, end: day, axis, name: formatLong(day) });
  }
  return buckets;
}

/** Aya değen haftalar. Haftalık hedefle karşılaştırılabilsin diye tam hafta olarak alınır. */
export function getWeeks(start: string, end: string): Bucket[] {
  const weeks: Bucket[] = [];
  for (let day = weekStart(start); day <= end; day = addDays(day, 7)) {
    const last = addDays(day, 6);
    weeks.push({
      start: day,
      end: last,
      axis: `${dayNumber(day)}–${dayNumber(last)}`,
      name: `${formatShort(day)} – ${formatShort(last)}`,
    });
  }
  return weeks;
}

/** Ayın haftaları, ayın dışına taşan günler olmadan */
export function getMonthWeeks(year: number, month: number): Bucket[] {
  const [first, last] = monthRange(year, month);
  return getWeeks(first, last).map((week) => {
    const start = week.start < first ? first : week.start;
    const end = week.end > last ? last : week.end;
    const single = start === end;
    return {
      start,
      end,
      axis: single ? String(dayNumber(start)) : `${dayNumber(start)}–${dayNumber(end)}`,
      name: single ? formatShort(start) : `${formatShort(start)} – ${formatShort(end)}`,
    };
  });
}

export function toBars(buckets: Bucket[], series: Series, combine: 'sum' | 'max'): Bar[] {
  return buckets.map(({ start, end, axis, name }) => {
    const values = Object.entries(series)
      .filter(([day]) => day >= start && day <= end)
      .map(([, value]) => value);
    const value =
      combine === 'sum' ? values.reduce((sum, item) => sum + item, 0) : Math.max(0, ...values);
    return { axis, name, value: round(value) };
  });
}

function pick(series: Series, start: string, end: string): Series {
  return Object.fromEntries(
    Object.entries(series)
      .filter(([day, value]) => day >= start && day <= end && value > 0)
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

/** Yapılan her gün için 1 */
export function getDoneSeries(habit: Habit, start: string, end: string): Series {
  return pick(Object.fromEntries(Object.keys(habit.done).map((day) => [day, 1])), start, end);
}

/** Miktar girilen günler, hedefin altında kalanlar dahil; tek dokunuşla işaretlenen alışkanlıkta boştur. */
export function getAmountSeries(habit: Habit, start: string, end: string): Series {
  return habit.skipAmount ? {} : pick({ ...habit.partial, ...habit.done }, start, end);
}

/** Grafikteki hedef çizgisi; çubuk başına bir değer, hedefi olmayanda null */
export type Target = { values: (number | null)[]; label: string };

/** Dönemde geçerli olan hedefler sırayla: "8", arada değiştiyse "8 → 10" */
function describeTargets(values: (number | undefined)[]): string {
  return values
    .filter((value) => value !== undefined)
    .filter((value, i, all) => value !== all[i - 1])
    .map(formatAmount)
    .join(' → ');
}

/** Ayın günlük miktar hedefleri; hiç hedef yoksa undefined */
export function getDailyTargets(habit: Habit, days: Bucket[]): Target | undefined {
  const targets = days.map(({ start }) => dailyTargetOn(habit, start));
  const label = describeTargets(targets);
  if (!label) return undefined;
  return {
    values: targets.map((value) => value ?? null),
    label: t('chart.dailyTarget', { target: label, unit: unitLabel(habit.unit) }),
  };
}

/** Haftaların hedefleri. Yazıda, verilen günlerde seçili olan haftalık hedefler geçer. */
export function getWeekTargets(
  habit: Habit,
  weeks: Bucket[],
  start: string,
  end: string,
): Target | undefined {
  const values = weeks.map((week) => getWeekTarget(habit, week.start) || null);
  if (values.every((value) => value === null)) return undefined;
  const goals: number[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    goals.push(goalOn(habit, day).weeklyTarget);
  }
  // Çoğul biçim, yazıdaki son hedefe göre seçilir: "3 → 5 gün".
  const label = tp('chart.weeklyTarget', goals[goals.length - 1] ?? 0, { target: describeTargets(goals) });
  return { values, label };
}

/** Alışkanlığın şu anki türüyle girilmiş detaylar */
function getDetails(habit: Habit, start: string, end: string) {
  return Object.entries(habit.details ?? {})
    .filter(([day, { template }]) => day >= start && day <= end && template === habit.template)
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

/** Detaydaki bir sayı alanı, örn. koşu süresi */
export function getFieldSeries(habit: Habit, key: string, start: string, end: string): Series {
  return Object.fromEntries(
    getDetails(habit, start, end).flatMap(([day, { values }]) =>
      typeof values[key] === 'number' ? [[day, values[key]]] : [],
    ),
  );
}

const MAX_GROUPS = 5;

/** Miktarın metin alanına göre dağılımı, örn. kitap başına sayfa. Metin hiç girilmediyse boştur. */
export function getGroups(
  habit: Habit,
  key: string,
  amounts: Series,
): { name: string; value: number }[] {
  const totals = new Map<string, number>();
  let unnamed = 0;
  for (const [day, amount] of Object.entries(amounts)) {
    const text = habit.details?.[day]?.values[key];
    if (typeof text === 'string') totals.set(text, round((totals.get(text) ?? 0) + amount));
    else unnamed = round(unnamed + amount);
  }
  if (totals.size === 0) return [];
  const sorted = [...totals]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const other = sorted.slice(MAX_GROUPS).reduce((sum, { value }) => sum + value, 0);
  return [
    ...sorted.slice(0, MAX_GROUPS),
    ...(other > 0 ? [{ name: t('chart.others'), value: round(other) }] : []),
    ...(unnamed > 0 ? [{ name: t('chart.unnamed'), value: unnamed }] : []),
  ];
}

/** Pazartesiden pazara, o gün kaç kez yapıldığı */
export function getWeekdayBars(done: Series): Bar[] {
  const days = Object.keys(done);
  const [names, axes] = [weekdayLabels('long'), weekdayLabels('short')];
  return Array.from({ length: 7 }, (_, i) => {
    const value = days.filter((day) => addDays(weekStart(day), i) === day).length;
    return { axis: axes[i], name: names[i], value };
  });
}

/** Dönemde üst üste yapılan en fazla gün. Ara verilen ve planda olmayan günler seriyi bozmaz. */
export function getLongestStreak(
  habit: Habit,
  start: string,
  end: string,
  today: string,
): number {
  const first = firstDay(habit);
  const last = lastDay(habit, today);
  let longest = 0;
  let streak = 0;
  for (let day = first > start ? first : start; day <= end && day <= last; day = addDays(day, 1)) {
    if (isDone(habit.done, day)) streak += 1;
    else if (isExpected(habit, day)) streak = 0;
    longest = Math.max(longest, streak);
  }
  return longest;
}

/** Dönemin, takibin son gününü aşmayan aralığı */
export function getRange(
  habit: Habit,
  buckets: Bucket[],
  today: string,
): { start: string; end: string } {
  const end = buckets[buckets.length - 1].end;
  const last = lastDay(habit, today);
  return { start: buckets[0].start, end: last < end ? last : end };
}

/** Eksen çizgileri: 0'dan başlayan, en büyük değeri kapsayan yuvarlak sayılar */
export function getTicks(max: number): number[] {
  const raw = max / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const factor = [1, 2, 5, 10].find((item) => item * power >= raw * 0.999) ?? 10;
  // Tam sayılarda 0,5 gibi ara çizgi çıkmasın; miktarlar en fazla 2 ondalıklıdır.
  const step = Math.max(Number.isInteger(max) ? 1 : 0.01, factor * power);
  const count = Math.max(1, Math.ceil(max / step - 1e-9));
  return Array.from({ length: count + 1 }, (_, i) => round(i * step));
}

/** Sıfırdan başlaması gerekmeyen eksen: verilen aralığı kapsayan, eşit aralıklı yuvarlak sayılar */
export function getRangeTicks(min: number, max: number): number[] {
  const raw = (max - min || Math.max(max * 0.1, 1)) / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const factor = [1, 2, 5, 10].find((item) => item * power >= raw * 0.999) ?? 10;
  const step = Math.max(Number.isInteger(min) && Number.isInteger(max) ? 1 : 0.1, factor * power);
  const first = Math.max(0, Math.floor(min / step + 1e-9) - (min === max ? 1 : 0));
  const last = Math.max(first + 1, Math.ceil(max / step - 1e-9) + (min === max ? 1 : 0));
  return Array.from({ length: last - first + 1 }, (_, i) => round((first + i) * step));
}

/** Eksende yer kaplamasın diye: 12000 → "12 bin" */
/** Yan yana iki eksen yazısının (örn. "Oca" ve "Şub") birbirine değmeden durabildiği aralık */
const MIN_LABEL_GAP = 20;

/** Eksen yazıları sığmayınca kaçta birinin yazılacağı. gap: iki yazının ortası arasındaki uzaklık */
export function getLabelStep(gap: number, fontScale: number): number {
  // Eksen yazıları en çok bu kadar büyür.
  return Math.max(1, Math.ceil((MIN_LABEL_GAP * Math.min(Math.max(fontScale, 1), 1.1)) / gap));
}

/** Sütunların altındaki yazılardan sığanlar; ötekiler boş döner. */
export function thinLabels(labels: string[], slotWidth: number, fontScale: number): string[] {
  const filled = labels.flatMap((label, i) => (label === '' ? [] : [i]));
  if (filled.length < 2) return labels;
  const step = getLabelStep((filled[1] - filled[0]) * slotWidth, fontScale);
  return labels.map((label, i) => (filled.indexOf(i) % step === 0 ? label : ''));
}

export function formatTick(value: number): string {
  return value >= 10_000 ? t('chart.thousand', { value: formatAmount(round(value / 1000)) }) : formatAmount(value);
}
