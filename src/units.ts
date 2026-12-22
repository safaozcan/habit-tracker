import { allForms, tp } from './i18n';

/** Hazır birimler. Sıra, birim seçicideki sıradır. */
export const UNIT_IDS = [
  'piece',
  'times',
  'minute',
  'hour',
  'meter',
  'km',
  'step',
  'kg',
  'gram',
  'liter',
  'glass',
  'page',
] as const;

/** Birim seçicide görünmeyen, yalnızca hazır alışkanlıkların kullandığı birimler */
const PRESET_ONLY_UNIT_IDS = ['calorie'] as const;

export type UnitId = (typeof UNIT_IDS)[number] | (typeof PRESET_ONLY_UNIT_IDS)[number];

const FOLD: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  Ş: 's',
  ş: 's',
  Ğ: 'g',
  ğ: 'g',
  Ü: 'u',
  ü: 'u',
  Ö: 'o',
  ö: 'o',
  Ç: 'c',
  ç: 'c',
};

/** Büyük/küçük harf ve Türkçe karakter farkını yok sayar: "ŞINAV" → "sinav" */
export function fold(text: string): string {
  return text.replace(/[İIıŞşĞğÜüÖöÇç]/g, (letter) => FOLD[letter]).toLowerCase();
}

const clean = (text: string) => fold(text.trim());

/** Kimlik ve bütün dillerdeki adlar; kayıtlı eski veri Türkçe sözcük içerir ("kez", "sayfa"). */
const lookupTable = new Map<string, UnitId>();
for (const id of [...UNIT_IDS, ...PRESET_ONLY_UNIT_IDS]) {
  lookupTable.set(clean(id), id);
  for (const form of allForms(`unit.${id}`)) lookupTable.set(clean(form), id);
}

/** Kimliği ya da herhangi bir dildeki tekil/çoğul adı tanır */
export function unitId(unit: string): UnitId | null {
  return lookupTable.get(clean(unit)) ?? null;
}

/** Bilinen birimi etkin dilde yazar; bilinmeyeni olduğu gibi döner. */
export function unitLabel(unit: string, count = 2): string {
  const id = unitId(unit);
  return id ? tp(`unit.${id}`, count) : unit;
}

/** Kaydederken: bilinen birimin kimliği, yoksa kırpılmış metin */
export function normalizeUnit(text: string): string {
  return unitId(text) ?? text.trim();
}

/** "Kez" ile sayılan (yapıldı/yapılmadı türü) birim mi */
export function isTimesUnit(unit: string): boolean {
  return unitId(unit) === 'times';
}

/** Birim seçicide bir düğmesi var mı? Yalnızca hazırların kullandığı birimler ("kalori") yoktur. */
export function isPickerUnit(unit: string): boolean {
  const id = unitId(unit);
  return id !== null && (UNIT_IDS as readonly string[]).includes(id);
}
