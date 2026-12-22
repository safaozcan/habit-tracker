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

export type Language = 'tr' | 'en';
export type LanguageChoice = 'system' | Language;

/** Desteklenen diller. Yeni dil: buraya bir satır ve locales/ altına bir JSON eklenir. */
export const LANGUAGES: { id: Language; label: string; tag: string }[] = [
  { id: 'tr', label: 'Türkçe', tag: 'tr-TR' },
  { id: 'en', label: 'English', tag: 'en-US' },
];

/** Telefon dili desteklenmiyorsa kullanılan dil */
export const FALLBACK_LANGUAGE: Language = 'en';

/** Mesajlardaki `{n|ad}` yer tutucuları için dile özgü biçimlendiriciler. Kayıtlı değilse değer düz yazılır. */
export const FORMATTERS: Partial<Record<Language, Record<string, (value: string | number) => string>>> = {
  tr: {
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
  },
};
