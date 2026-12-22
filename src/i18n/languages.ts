import { withAccusative, withLocative, withPossessive } from './grammar/tr';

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
export const FORMATTERS: Partial<Record<Language, Record<string, (value: number) => string>>> = {
  tr: {
    possessive: withPossessive,
    accusative: withAccusative,
    locative: withLocative,
  },
};
