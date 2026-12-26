import {
  fromMonthName,
  fromYear,
  inMonthName,
  inYear,
  withAccusative,
  withLocative,
  withMonthName,
  withPossessive,
  withYear,
} from './grammar/tr';
import en from './locales/en.json';
import tr from './locales/tr.json';

export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
type Formatters = Record<string, (value: string | number) => string>;

/** Mesajlardaki `{n|ad}` yer tutucuları için dile özgü biçimlendiriciler. Kayıtlı değilse değer düz yazılır. */
const TR_FORMATTERS: Formatters = {
  possessive: (value) => withPossessive(Number(value)),
  accusative: (value) => withAccusative(Number(value)),
  locative: (value) => withLocative(Number(value)),
  // Ay adı alır: "Kasım" → "Kasım'da", "Kasım'dan", "Kasım'la"
  inMonth: (name) => inMonthName(String(name)),
  fromMonth: (name) => fromMonthName(String(name)),
  withMonth: (name) => withMonthName(String(name)),
  // Yıl alır: 2026 → "2026'da", "2026'dan", "2026'yla"
  inYear: (year) => inYear(Number(year)),
  fromYear: (year) => fromYear(Number(year)),
  withYear: (year) => withYear(Number(year)),
};

/**
 * Desteklenen diller: tek kayıt. Yeni dil = buraya bir satır (JSON import'u, çoğul işlevi, varsa
 * biçimlendiriciler). Çoğul kategorisi çalışma anında Intl.PluralRules'a değil, bu işleve dayanır
 * (Hermes'te Intl eksik olabilir).
 */
export const LANGUAGES = [
  {
    id: 'tr',
    label: 'Türkçe',
    tag: 'tr-TR',
    messages: tr as Record<string, unknown>,
    plural: (n: number): PluralCategory => (n === 1 ? 'one' : 'other'),
    formatters: TR_FORMATTERS as Formatters | undefined,
  },
  {
    id: 'en',
    label: 'English',
    tag: 'en-US',
    messages: en as Record<string, unknown>,
    plural: (n: number): PluralCategory => (n === 1 ? 'one' : 'other'),
    formatters: undefined as Formatters | undefined,
  },
] as const;

export type Language = (typeof LANGUAGES)[number]['id'];
export type LanguageChoice = 'system' | Language;

/** Dil seçilmediyse uygulama, telefonun dili ne olursa olsun İngilizce açılır. */
export const DEFAULT_LANGUAGE_CHOICE: LanguageChoice = 'en';

/** Telefon dili desteklenmiyorsa kullanılan dil */
export const FALLBACK_LANGUAGE: Language = 'en';
