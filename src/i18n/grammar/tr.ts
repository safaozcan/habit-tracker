/** Türkçe ekler: sayı, ay ve yıl sözcüklerine gelen hâl ekleri */

const ONES = ['', "'i", "'si", "'ü", "'ü", "'i", "'sı", "'si", "'i", "'u"];
const TENS = ['', "'u", "'si", "'u", "'ı", "'si", "'ı", "'i", "'i", "'ı"];

/** 2 → "2'si", 73 → "73'ü" (0-100) */
export function withPossessive(value: number): string {
  if (value === 0) return "0'ı";
  if (value === 100) return "100'ü";
  return `${value}${ONES[value % 10] || TENS[value / 10]}`;
}

/** 73 → "73'ünü" */
export function withAccusative(value: number): string {
  const text = withPossessive(value);
  return `${text}n${text[text.length - 1]}`;
}

const FRONT_MONTHS = ['Eylül', 'Ekim'];
const HARD_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Mayıs', 'Ağustos', 'Aralık'];

/** "Kasım'da" */
export function inMonthName(name: string): string {
  return `${name}'${HARD_MONTHS.includes(name) ? 't' : 'd'}${FRONT_MONTHS.includes(name) ? 'e' : 'a'}`;
}

/** "Kasım'dan" */
export function fromMonthName(name: string): string {
  return `${inMonthName(name)}n`;
}

/** "Kasım'la" */
export function withMonthName(name: string): string {
  return `${name}'l${FRONT_MONTHS.includes(name) ? 'e' : 'a'}`;
}

/** 22 → "22'sinde" */
export function withLocative(value: number): string {
  const text = withPossessive(value);
  return `${text}n${'iü'.includes(text[text.length - 1]) ? 'de' : 'da'}`;
}

// Yılın okunuşundaki son sözcüğe göre (2026 → altı, 2030 → otuz)
const YEAR_FROM = ['', 'den', 'den', 'ten', 'ten', 'ten', 'dan', 'den', 'den', 'dan'];
const YEAR_TENS_FROM = ['den', 'dan', 'den', 'dan', 'tan', 'den', 'tan', 'ten', 'den', 'dan'];
const YEAR_WITH = ['', 'le', 'yle', 'le', 'le', 'le', 'yla', 'yle', 'le', 'la'];
const YEAR_TENS_WITH = ['le', 'la', 'yle', 'la', 'la', 'yle', 'la', 'le', 'le', 'la'];

function yearSuffix(year: number, ones: string[], tens: string[]): string {
  return ones[year % 10] || tens[Math.floor(year / 10) % 10];
}

/** "2025'ten" */
export function fromYear(year: number): string {
  return `${year}'${yearSuffix(year, YEAR_FROM, YEAR_TENS_FROM)}`;
}

/** "2026'da" */
export function inYear(year: number): string {
  return fromYear(year).slice(0, -1);
}

/** "2025'le" */
export function withYear(year: number): string {
  return `${year}'${yearSuffix(year, YEAR_WITH, YEAR_TENS_WITH)}`;
}
