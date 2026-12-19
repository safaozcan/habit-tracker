/**
 * Türkçe yazımla girilen miktarı sayıya çevirir: "2,5", "2.5", "8.000", "1.250,5".
 * Geçersizse ya da sıfırsa null döner.
 */
export function parseAmount(input: string): number | null {
  const text = input.trim();
  let normalized: string;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text)) {
    normalized = text.replace(/\./g, '').replace(',', '.');
  } else if (/^\d+([.,]\d{1,2})?$/.test(text)) {
    normalized = text.replace(',', '.');
  } else {
    return null;
  }
  const value = Number(normalized);
  return value > 0 ? value : null;
}

/** 8000 → "8.000", 2.5 → "2,5" */
export function formatAmount(value: number): string {
  const [whole, fraction] = String(value).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, '.');
  return fraction ? `${grouped},${fraction}` : grouped;
}
