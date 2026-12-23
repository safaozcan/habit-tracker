// Yedek dosyası: bütün alışkanlıklar ve ayarlar tek bir JSON metnindedir.
// Okurken her alan denetlenir; bozuk bir dosya, açılmayan bir uygulamaya yol açmasın.

import { CARD_PARTS, type CardPart } from './cardParts';
import { addDays } from './dates';
import { LANGUAGES, type LanguageChoice } from './i18n/languages';
import { MUSCLES } from './muscles';
import { getPalette, type PaletteId } from './palettes';
import { upgradeHabits, type Habit, type StoredHabit, type ThemeMode } from './storage';
import { TEMPLATES } from './templates';

const APP = 'habit-tracker';
/** Eski sürümlerin okuyamayacağı bir değişiklikte artar. */
const VERSION = 1;

export type Settings = {
  themeMode: ThemeMode;
  language: LanguageChoice;
  palette: PaletteId;
  hiddenParts: CardPart[];
};

export type Backup = {
  /** Yedeğin alındığı gün */
  createdOn: string;
  habits: Habit[];
  /** Yalnızca bu sürümün tanıdığı ayarlar */
  settings: Partial<Settings>;
};

/** newer: dosya, uygulamanın daha yeni bir sürümünden */
export type BackupResult = { ok: true; backup: Backup } | { ok: false; reason: 'invalid' | 'newer' };

export function createBackup(habits: Habit[], settings: Settings, today: string): string {
  return JSON.stringify({ app: APP, version: VERSION, createdOn: today, habits, settings });
}

export function readBackup(text: string): BackupResult {
  const invalid = { ok: false, reason: 'invalid' } as const;
  let file: unknown;
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return invalid;
  }
  if (!isObject(file) || file.app !== APP || typeof file.version !== 'number') return invalid;
  if (file.version > VERSION) return { ok: false, reason: 'newer' };
  const { createdOn, habits, settings } = file;
  if (!isDay(createdOn) || !isListOf(habits, isHabit)) return invalid;
  if (new Set(habits.map(({ id }) => id)).size !== habits.length) return invalid;
  return { ok: true, backup: { createdOn, habits: upgradeHabits(habits), settings: readSettings(settings) } };
}

function readSettings(stored: unknown): Partial<Settings> {
  if (!isObject(stored)) return {};
  const { themeMode, language, palette, hiddenParts } = stored;
  const settings: Partial<Settings> = {};
  if (themeMode === 'system' || themeMode === 'light' || themeMode === 'dark') settings.themeMode = themeMode;
  const known = language === 'system' ? language : LANGUAGES.find(({ id }) => id === language)?.id;
  if (known) settings.language = known;
  if (typeof palette === 'string' && getPalette(palette).id === palette) settings.palette = palette as PaletteId;
  if (Array.isArray(hiddenParts)) {
    settings.hiddenParts = CARD_PARTS.map(({ id }) => id).filter((id) => hiddenParts.includes(id));
  }
  return settings;
}

type Check = (value: unknown) => boolean;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isListOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[];
function isListOf(value: unknown, check: Check): boolean;
function isListOf(value: unknown, check: Check): boolean {
  return Array.isArray(value) && value.every(check);
}

const isText: Check = (value) => typeof value === 'string';
const isFlag: Check = (value) => typeof value === 'boolean';
const isNumber: Check = (value) => Number.isFinite(value);
const isWeekday: Check = (value) => Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 6;
const isTime: Check = (value) => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isTemplate: Check = (value) => TEMPLATES.some(({ id }) => id === value);
const isMuscle: Check = (value) => MUSCLES.some((id) => id === value);

/** Takvimde olan bir gün: "2026-02-31" değildir. */
function isDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && addDays(value, 0) === value;
}

const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || check(value);

const mapOf =
  (isKey: Check, check: Check): Check =>
  (value) =>
    isObject(value) && Object.entries(value).every(([key, item]) => isKey(key) && check(item));

const byDay = (check: Check) => mapOf(isDay, check);

const isGoal = (value: Record<string, unknown>) =>
  optional((target) => isWeekday(Number(target) - 1))(value.weeklyTarget) &&
  optional((days) => isListOf(days, isWeekday))(value.weekdays);

/** Liste satırı: hareketin adı ve setleri. Eski kayıtlarda set sayısı düz sayıdır. */
const isItem: Check = (value) =>
  isObject(value) &&
  isText(value.name) &&
  Object.values(value).every(
    (field) => isText(field) || isNumber(field) || isListOf(field, mapOf(isText, isNumber)),
  );

const isDetails: Check = (value) =>
  isObject(value) &&
  isTemplate(value.template) &&
  mapOf(isText, (field) => isNumber(field) || isText(field) || isListOf(field, isItem))(value.values);

function isHabit(value: unknown): value is StoredHabit {
  if (!isObject(value)) return false;
  const { id, name, color } = value;
  return (
    typeof id === 'string' &&
    id !== '' &&
    typeof name === 'string' &&
    name.trim() !== '' &&
    typeof color === 'string' &&
    /^#[\da-f]{6}$/i.test(color) &&
    isText(value.emoji) &&
    isGoal(value) &&
    byDay((amount) => amount === true || isNumber(amount))(value.done) &&
    optional(isText)(value.presetId) &&
    optional(isText)(value.unit) &&
    optional(isFlag)(value.skipAmount) &&
    optional(isTemplate)(value.template) &&
    optional((goals) => isListOf(goals, (goal) => isObject(goal) && isDay(goal.until) && isGoal(goal)))(
      value.goalHistory,
    ) &&
    optional((pauses) =>
      isListOf(pauses, (pause) => isObject(pause) && isDay(pause.from) && optional(isDay)(pause.to)),
    )(value.pauses) &&
    optional(isNumber)(value.dailyTarget) &&
    optional((targets) =>
      isListOf(
        targets,
        (target) => isObject(target) && isDay(target.until) && optional(isNumber)(target.dailyTarget),
      ),
    )(value.dailyTargetHistory) &&
    optional(isNumber)(value.savingsGoal) &&
    optional(isNumber)(value.quickAdd) &&
    optional((times) => isTime(times) || mapOf((day) => isWeekday(Number(day)), isTime)(times))(value.reminder) &&
    optional(isDay)(value.createdOn) &&
    optional(isDay)(value.deletedOn) &&
    optional(isFlag)(value.hidden) &&
    optional(byDay(isNumber))(value.partial) &&
    optional(byDay(isDetails))(value.details) &&
    optional(mapOf(isText, isMuscle))(value.muscles) &&
    optional(byDay(isText))(value.notes)
  );
}
