import { getLanguageTag } from './i18n';

/** Etkin dilin binlik ve ondalık ayracı. Intl çıktısı parçalardan okunur. */
function separators(): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(getLanguageTag()).formatToParts(11111.5);
  return {
    group: parts.find((part) => part.type === 'group')?.value ?? ',',
    decimal: parts.find((part) => part.type === 'decimal')?.value ?? '.',
  };
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Etkin dilin yazımıyla girilen miktarı sayıya çevirir: Türkçede "2,5", "2.5", "8.000", "1.250,5";
 * İngilizcede "2.5", "2,5", "8,000", "1,250.5". Geçersizse ya da sıfırsa null döner.
 */
export function parseAmount(input: string): number | null {
  const text = input.trim();
  const { group, decimal } = separators();
  const grouped = new RegExp(`^\\d{1,3}(${escape(group)}\\d{3})+(${escape(decimal)}\\d{1,2})?$`);
  let normalized: string;
  if (grouped.test(text)) {
    normalized = text.split(group).join('').replace(decimal, '.');
  } else if (/^\d+([.,]\d{1,2})?$/.test(text)) {
    normalized = text.replace(',', '.');
  } else {
    return null;
  }
  const value = Number(normalized);
  return value > 0 ? value : null;
}

/** Türkçede 8000 → "8.000", 2.5 → "2,5"; İngilizcede "8,000", "2.5" */
export function formatAmount(value: number): string {
  const { group, decimal } = separators();
  const [whole, fraction] = String(value).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, group);
  return fraction ? `${grouped}${decimal}${fraction}` : grouped;
}
