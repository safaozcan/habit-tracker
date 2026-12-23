import { getAmountSeries, round, type Series } from './charts';
import { addDays, weekStart } from './dates';
import type { Habit } from './storage';
import { unitId } from './units';

/** Süresi olan bir gün, örn. ders çalışma */
export type Session = {
  day: string;
  minutes: number;
  /** Gruplandığı metin, örn. konu */
  group?: string;
  type?: string;
  /** 1-5 */
  rating?: number;
  /** Başlamadan önceki puan, 1-5 */
  before?: number;
};

/** Grubun ve puanın okunduğu detay alanları */
export type SessionKeys = { group: string; rating: string; before?: string };

/** Miktarın dakika karşılığı için çarpan */
export function minuteFactor(unit: string): number {
  return unitId(unit) === 'hour' ? 60 : 1;
}

/** Aralıkta süresi girilmiş günler, eskiden yeniye. Detaysız eski miktarlar da sayılır. */
export function getSessions(habit: Habit, keys: SessionKeys, start = '', end = '9999'): Session[] {
  const factor = minuteFactor(habit.unit);
  return Object.entries(getAmountSeries(habit, start, end)).map(([day, amount]) => {
    const details = habit.details?.[day];
    const values = details?.template === habit.template ? details.values : {};
    const score = (key: string | undefined) => {
      const value = key && values[key];
      return typeof value === 'number' ? value : undefined;
    };
    const text = (key: string) => (typeof values[key] === 'string' ? values[key] : undefined);
    return {
      day,
      minutes: amount * factor,
      group: text(keys.group),
      type: text('type'),
      rating: score(keys.rating),
      before: score(keys.before),
    };
  });
}

/** Verilen sayıların ortalaması; hiç yoksa null */
export function average(values: (number | undefined)[]): number | null {
  const numbers = values.filter((value) => value !== undefined);
  return numbers.length > 0 ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : null;
}

export function getSessionTotals(sessions: Session[]) {
  const minutes = sessions.reduce((sum, session) => sum + session.minutes, 0);
  return {
    count: sessions.length,
    minutes,
    average: sessions.length > 0 ? minutes / sessions.length : 0,
    rating: average(sessions.map(({ rating }) => rating)),
  };
}

export type Period = { start: string; end: string; value: number };

function getBest(series: Series, startOf: (day: string) => string, endOf: (start: string) => string) {
  const totals = new Map<string, number>();
  for (const [day, value] of Object.entries(series)) {
    totals.set(startOf(day), (totals.get(startOf(day)) ?? 0) + value);
  }
  const [best] = [...totals].sort(([, a], [, b]) => b - a);
  return best && best[1] > 0
    ? { start: best[0], end: endOf(best[0]), value: round(best[1]) }
    : null;
}

/** Toplamı en yüksek hafta (Pazartesi-Pazar); eşitlikte ilki */
export function getBestWeek(series: Series): Period | null {
  return getBest(series, weekStart, (start) => addDays(start, 6));
}

/** Toplamı en yüksek ay */
export function getBestMonth(series: Series): Period | null {
  return getBest(
    series,
    (day) => `${day.slice(0, 7)}-01`,
    (start) => addDays(`${addDays(start, 31).slice(0, 7)}-01`, -1),
  );
}

export type Group = { name: string; minutes: number; last: string; rating: number | null };

/** Gruplar; son yapılandan eskiye */
export function getSessionGroups(sessions: Session[]): Group[] {
  const groups = new Map<string, Session[]>();
  for (const session of sessions) {
    if (session.group) groups.set(session.group, [...(groups.get(session.group) ?? []), session]);
  }
  return [...groups]
    .map(([name, items]) => ({
      name,
      minutes: round(items.reduce((sum, item) => sum + item.minutes, 0)),
      last: items[items.length - 1].day,
      rating: average(items.map(({ rating }) => rating)),
    }))
    .sort((a, b) => (a.last < b.last ? 1 : -1));
}

export type Mood = { name: string | null; count: number; before: number; after: number };

/** Ruh hâlinin önceki ve sonraki ortalaması: ilki hepsi (adı null), sonrakiler en çok yapılan türler */
export function getMoods(sessions: Session[]): Mood[] {
  const rated = sessions.filter(({ before, rating }) => before !== undefined && rating !== undefined);
  const mood = (name: string | null, items: Session[]): Mood => ({
    name,
    count: items.length,
    before: average(items.map(({ before }) => before)) ?? 0,
    after: average(items.map(({ rating }) => rating)) ?? 0,
  });
  if (rated.length === 0) return [];
  const names = [...new Set(rated.flatMap(({ group }) => group ?? []))];
  return [
    mood(null, rated),
    ...names
      .map((name) => mood(name, rated.filter(({ group }) => group === name)))
      .sort((a, b) => b.count - a.count),
  ];
}
