import { useSyncExternalStore } from 'react';
import {
  DEFAULT_LANGUAGE_CHOICE,
  FALLBACK_LANGUAGE,
  LANGUAGES,
  type Language,
  type LanguageChoice,
} from './languages';
import tr from './locales/tr.json';

export { DEFAULT_LANGUAGE_CHOICE, LANGUAGES, type Language, type LanguageChoice };

type PluralMessage = { one?: string; other: string; [category: string]: string | undefined };
type Message = string | string[] | PluralMessage;
type Params = Record<string, string | number>;

// Anahtar türleri kaynak dil olan tr.json'dan türetilir.
type Source = typeof tr;
export type MessageKey = { [K in keyof Source]: Source[K] extends string ? K : never }[keyof Source];
export type PluralKey = {
  [K in keyof Source]: Source[K] extends string | readonly string[] ? never : K;
}[keyof Source];
export type ListKey = { [K in keyof Source]: Source[K] extends readonly string[] ? K : never }[keyof Source];

const MESSAGES = Object.fromEntries(LANGUAGES.map((lang) => [lang.id, lang.messages])) as Record<
  Language,
  Record<string, Message>
>;
const SOURCE_LANGUAGE: Language = 'tr';

let current: Language = SOURCE_LANGUAGE;
const listeners = new Set<() => void>();

export function getLanguage(): Language {
  return current;
}

function languageEntry() {
  return LANGUAGES.find((lang) => lang.id === current) ?? LANGUAGES[0];
}

/** Etkin dilin yerel ayar/yerel ayar etiketi ("tr-TR", "en-US") */
export function getLanguageTag(): string {
  return languageEntry().tag;
}

export function setLanguage(lang: Language): void {
  if (lang === current) return;
  current = lang;
  listeners.forEach((listener) => listener());
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Telefon dillerinden ("en-GB", "tr") desteklenen ilkini seçer; hiçbiri yoksa İngilizce. */
export function resolveLanguage(choice: LanguageChoice, deviceCodes: (string | null)[]): Language {
  if (choice !== 'system') return choice;
  for (const code of deviceCodes) {
    const base = code?.split(/[-_]/)[0]?.toLowerCase();
    const match = LANGUAGES.find((lang) => lang.id === base);
    if (match) return match.id;
  }
  return FALLBACK_LANGUAGE;
}

/** Etkin dilde değeri bulur; eksikse kaynak dile düşer, anahtar adı asla dönmez. */
function lookup(key: string): Message {
  return MESSAGES[current][key] ?? MESSAGES[SOURCE_LANGUAGE][key];
}

/** Büyük harfle başlayan yer tutucu ({Item}), küçük harfli parametrenin ilk harfi büyütülmüş hâlidir. */
function capitalized(value: string | number): string {
  const text = String(value);
  return text.charAt(0).toLocaleUpperCase(getLanguageTag()) + text.slice(1);
}

function fill(text: string, params?: Params): string {
  return text.replace(/\{(\w+)(?:\|(\w+))?\}/g, (match, name: string, format?: string) => {
    let value = params?.[name];
    if (value === undefined && /^[A-Z]/.test(name)) {
      const base = params?.[name.charAt(0).toLowerCase() + name.slice(1)];
      if (base !== undefined) value = capitalized(base);
    }
    if (value === undefined) return match;
    const formatter = format ? languageEntry().formatters?.[format] : undefined;
    return formatter ? formatter(value) : String(value);
  });
}

export function t(key: MessageKey, params?: Params): string {
  return fill(lookup(key) as string, params);
}

/** Çoğul seçimli metin; `count` otomatik olarak `{count}` yer tutucusuna girer. */
export function tp(key: PluralKey, count: number, params?: Params): string {
  const message = lookup(key) as PluralMessage;
  const text = message[languageEntry().plural(count)] ?? message.other;
  return fill(text, { count, ...params });
}

export function tl(key: ListKey): string[] {
  return lookup(key) as string[];
}

/** Bütün dillerde arama gerektiren yerler için (eski kayıt eşleşmesi, tür tahmini) */
export function allLanguages<T>(pick: (lang: Language) => T): T[] {
  return LANGUAGES.map((lang) => pick(lang.id));
}

/** Çoğul metnin bütün dillerdeki bütün biçimleri (eski kayıt eşleşmesi için) */
export function allForms(key: PluralKey): string[] {
  return LANGUAGES.flatMap((lang) => {
    const message = (MESSAGES[lang.id][key] ?? MESSAGES[SOURCE_LANGUAGE][key]) as PluralMessage;
    return Object.values(message).filter((form): form is string => form !== undefined);
  });
}

/** Düz metnin bütün dillerdeki karşılıkları (tür tahmini anahtar kelimeleri için) */
export function allMessages(key: MessageKey): string[] {
  return LANGUAGES.map((lang) => (MESSAGES[lang.id][key] ?? MESSAGES[SOURCE_LANGUAGE][key]) as string);
}

/** Listenin verilen dildeki hâli; listenin sırası bütün dillerde aynıdır. */
export function listIn(lang: Language, key: ListKey): string[] {
  return (MESSAGES[lang][key] ?? MESSAGES[SOURCE_LANGUAGE][key]) as string[];
}

/** Ekranlar dile abone olur; dil değişince yeniden çizilir. */
export function useT() {
  const language = useSyncExternalStore(subscribeLanguage, getLanguage, getLanguage);
  return { t, tp, tl, language };
}
