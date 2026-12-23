import { t, type MessageKey } from './i18n';
import type { Theme } from './theme';

// Kullanıcının seçebileceği renk paletleri.
// Her palet, mevcut Theme tipiyle birebir aynı alanlara sahip bir açık ve bir koyu tema içerir.
// Kontrast (WCAG): metin/zemin ≥ 7:1, muted/kart ≥ 4.5:1, onAccent/accent ≥ 4.5:1, danger/kart ≥ 4.5:1.
// Not: Açık modda accent pastel olduğu için üzerine her zaman onAccent (koyu) yazılmalı;
// accent'i açık zeminde metin rengi olarak kullanma, okunmaz.
//
// habitColors: alışkanlıkların 20 rengi. Renk kartın ZEMİNİDİR; üzerindeki yazı, ikon ve halka
// light.text rengiyle (koyu) çizilir. darkCards olan paletin renkleri koyudur, orada dark.text kullanılır.
// Bütün paletler aynı sırayı izler (pembe, kırmızı, turuncu, sarı, yeşil, mavi, mor, nötr); palet değişince
// alışkanlığın rengi aynı sıradaki karşılığına geçer.
//
// check: Ana sayfadaki kartların onay düğmesi işaretlendiğinde bu yeşille dolar, ✓ onColor ile çizilir.
// Koyu yazılı kartlarda light, açık yazılı kartlarda dark kullanılır; kartın rengine karşı ≥ 3:1, ✓ ise ≥ 4.5:1.

export type PaletteId = 'nane' | 'bulut' | 'gece' | 'toprak' | 'lavanta' | 'limon' | 'makaron' | 'gokkusagi';

/** Alışkanlık rengi; adı `color.<id>` anahtarından gelir. */
export type HabitColor = { id: string; hex: string };

/** Ana sayfadaki kartların onay (tik) düğmesi: işaretlendiğinde dolgu rengi ve üstündeki ✓ rengi. */
export type CheckColors = { color: string; onColor: string };

export type Palette = {
  id: PaletteId;
  light: Theme;
  dark: Theme;
  /** Onay düğmesinin yeşili; açık ve koyu mod için ayrı. */
  check: { light: CheckColors; dark: CheckColors };
  /** Kart renkleri koyu; üstlerindeki yazı açık renk */
  darkCards?: boolean;
  habitColors: HabitColor[];
  /**
   * HABIT_COLORS'ın sırasıyla (mor, mavi, turkuaz, yeşil, turuncu, kırmızı, pembe, gri) bu paletteki karşılıkları;
   * böylece hazır alışkanlıklar kendi tonunda kalır. Yoksa (Makaron ve Gökkuşağı) renkler palete eşit dağılır.
   */
  baseColors?: string[];
};

export const PALETTES: Palette[] = [
  {
    id: 'nane',
    light: {
      dark: false,
      background: '#F1F8F4',
      card: '#FFFFFF',
      text: '#17302A',
      muted: '#556B63',
      subtle: '#DDEFE5',
      accent: '#8FD6B0',
      onAccent: '#123326',
      danger: '#C62F2F',
    },
    dark: {
      dark: true,
      background: '#0F1714',
      card: '#18221E',
      text: '#EEF6F2',
      muted: '#9FB3AA',
      subtle: '#26352F',
      accent: '#9FE0BE',
      onAccent: '#123326',
      danger: '#FF7B7B',
    },
    check: {
      light: { color: '#185F3B', onColor: '#FFFFFF' },
      dark: { color: '#6FD49B', onColor: '#0E1A12' },
    },
    baseColors: [
      'wisteria', 'coolBlue', 'mossyLake', 'clover',
      'melon', 'pomegranateFlower', 'peony', 'pebble',
    ],
    habitColors: [
      { id: 'peony', hex: '#F2A3C1' },
      { id: 'pomegranateFlower', hex: '#F6908D' },
      { id: 'salmon', hex: '#F8B09A' },
      { id: 'melon', hex: '#FBB77B' },
      { id: 'honey', hex: '#F1C364' },
      { id: 'daisy', hex: '#F2E075' },
      { id: 'keyLime', hex: '#D2E86D' },
      { id: 'sprout', hex: '#A7DA6D' },
      { id: 'clover', hex: '#7BC772' },
      { id: 'basil', hex: '#89DA9B' },
      { id: 'mintLeaf', hex: '#A3EAC3' },
      { id: 'meadow', hex: '#67CC9A' },
      { id: 'eucalyptus', hex: '#95C7B3' },
      { id: 'seafoam', hex: '#94E7D6' },
      { id: 'mossyLake', hex: '#68C4B8' },
      { id: 'glacier', hex: '#A6E0EA' },
      { id: 'coolBlue', hex: '#7FC4EC' },
      { id: 'wisteria', hex: '#BBACEB' },
      { id: 'pebble', hex: '#B6BDB0' },
      { id: 'silver', hex: '#CFDAD9' },
    ],
  },
  {
    id: 'bulut',
    light: {
      dark: false,
      background: '#F1F6FC',
      card: '#FFFFFF',
      text: '#172338',
      muted: '#56637A',
      subtle: '#DDE8F6',
      accent: '#9DC4F0',
      onAccent: '#13284A',
      danger: '#C62F2F',
    },
    dark: {
      dark: true,
      background: '#0F141D',
      card: '#18202C',
      text: '#EEF3FA',
      muted: '#A0ACBF',
      subtle: '#273244',
      accent: '#A9CBF2',
      onAccent: '#13284A',
      danger: '#FF7B7B',
    },
    check: {
      light: { color: '#165E46', onColor: '#FFFFFF' },
      dark: { color: '#6CD3A9', onColor: '#0E1A12' },
    },
    baseColors: [
      'stormViolet', 'cornflower', 'turquoiseBay', 'highland',
      'sunset', 'redCloud', 'dawnPink', 'rainCloud',
    ],
    habitColors: [
      { id: 'dawnPink', hex: '#F3B2C7' },
      { id: 'redCloud', hex: '#F08E8E' },
      { id: 'sunset', hex: '#F6A47F' },
      { id: 'dawn', hex: '#F3C491' },
      { id: 'sunlight', hex: '#F3DE90' },
      { id: 'pasture', hex: '#B8D38B' },
      { id: 'highland', hex: '#82C38F' },
      { id: 'coastGreen', hex: '#9DDEC4' },
      { id: 'turquoiseBay', hex: '#5BC8C8' },
      { id: 'icyBlue', hex: '#BDE6F1' },
      { id: 'clearSky', hex: '#89D4F1' },
      { id: 'ocean', hex: '#5EB6E6' },
      { id: 'babyBlue', hex: '#B0D6FA' },
      { id: 'northWind', hex: '#9DBBD6' },
      { id: 'cornflower', hex: '#86AEF7' },
      { id: 'eveningBlue', hex: '#B7C0F8' },
      { id: 'stormViolet', hex: '#B5A0E5' },
      { id: 'rainCloud', hex: '#A5AFBC' },
      { id: 'smoke', hex: '#C2C8CF' },
      { id: 'whiteCloud', hex: '#DDE4EB' },
    ],
  },
  {
    id: 'gece',
    light: {
      dark: false,
      background: '#EFF2F8',
      card: '#FFFFFF',
      text: '#141C30',
      muted: '#56607A',
      subtle: '#DCE3F0',
      accent: '#9DB4E6',
      onAccent: '#14224A',
      danger: '#C62F2F',
    },
    dark: {
      dark: true,
      background: '#0C111D',
      card: '#161D2E',
      text: '#F4F6FA',
      muted: '#A3ADC2',
      subtle: '#263149',
      accent: '#A9BDEA',
      onAccent: '#14224A',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#1B6B43', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    darkCards: true,
    baseColors: [
      'ink', 'cobalt', 'petrol', 'forest',
      'rust', 'crimson', 'wine', 'graphite',
    ],
    habitColors: [
      { id: 'wine', hex: '#8A2F4B' },
      { id: 'pomegranate', hex: '#A8324A' },
      { id: 'crimson', hex: '#B23A34' },
      { id: 'rust', hex: '#A84A22' },
      { id: 'copper', hex: '#9C5A20' },
      { id: 'bronze', hex: '#8C6318' },
      { id: 'mustard', hex: '#756512' },
      { id: 'olive', hex: '#5F681E' },
      { id: 'khaki', hex: '#55663A' },
      { id: 'forest', hex: '#2F6B3A' },
      { id: 'pine', hex: '#1F6B52' },
      { id: 'petrol', hex: '#14686E' },
      { id: 'deepSea', hex: '#155E7D' },
      { id: 'steel', hex: '#41627F' },
      { id: 'cobalt', hex: '#1F55A8' },
      { id: 'navy', hex: '#243B7A' },
      { id: 'midnight', hex: '#41459A' },
      { id: 'ink', hex: '#5F3F9A' },
      { id: 'aubergine', hex: '#6E3A78' },
      { id: 'graphite', hex: '#4A5160' },
    ],
  },
  {
    id: 'toprak',
    light: {
      dark: false,
      background: '#F6F2EB',
      card: '#FFFFFF',
      text: '#17130E',
      muted: '#675E52',
      subtle: '#E9E0D2',
      accent: '#D6B183',
      onAccent: '#3A2610',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#14110D',
      card: '#1F1B15',
      text: '#F6F1E9',
      muted: '#B5AA9A',
      subtle: '#352E24',
      accent: '#DDBC92',
      onAccent: '#3A2610',
      danger: '#FF8A7A',
    },
    check: {
      light: { color: '#1B432B', onColor: '#FFFFFF' },
      dark: { color: '#8FD3A4', onColor: '#0E1A12' },
    },
    baseColors: [
      'dustyPlum', 'slate', 'lake', 'moss',
      'brick', 'terracotta', 'driedRose', 'stone',
    ],
    habitColors: [
      { id: 'driedRose', hex: '#C2938D' },
      { id: 'terracotta', hex: '#CC8977' },
      { id: 'brick', hex: '#CC7554' },
      { id: 'clay', hex: '#D19B78' },
      { id: 'leather', hex: '#BF9160' },
      { id: 'sand', hex: '#D6BA8C' },
      { id: 'wheat', hex: '#DCC987' },
      { id: 'mustard', hex: '#C6A94A' },
      { id: 'olive', hex: '#A3A35A' },
      { id: 'khaki', hex: '#B5B38E' },
      { id: 'moss', hex: '#8FA068' },
      { id: 'sage', hex: '#AEC2A2' },
      { id: 'pine', hex: '#7FA58A' },
      { id: 'lake', hex: '#7DADA6' },
      { id: 'mist', hex: '#9DBCC9' },
      { id: 'slate', hex: '#8399AF' },
      { id: 'storm', hex: '#9395C4' },
      { id: 'dustyPlum', hex: '#AC90B0' },
      { id: 'stone', hex: '#A89E92' },
      { id: 'ash', hex: '#B4B7B8' },
    ],
  },
  {
    id: 'lavanta',
    light: {
      dark: false,
      background: '#F6F3FC',
      card: '#FFFFFF',
      text: '#241C3A',
      muted: '#665E7E',
      subtle: '#E8E1F7',
      accent: '#C3B1F2',
      onAccent: '#2E1D66',
      danger: '#C62F2F',
    },
    dark: {
      dark: true,
      background: '#13101C',
      card: '#1C1828',
      text: '#F3F0FA',
      muted: '#ABA4C2',
      subtle: '#2E2842',
      accent: '#C9B9F5',
      onAccent: '#2E1D66',
      danger: '#FF7B7B',
    },
    check: {
      light: { color: '#195844', onColor: '#FFFFFF' },
      dark: { color: '#7AD7B2', onColor: '#0E1A12' },
    },
    baseColors: [
      'amethyst', 'bellflower', 'waterMint', 'rosemary',
      'ginger', 'poppy', 'camellia', 'lilacGray',
    ],
    habitColors: [
      { id: 'camellia', hex: '#F6A9CD' },
      { id: 'geranium', hex: '#F58397' },
      { id: 'poppy', hex: '#F8907C' },
      { id: 'ginger', hex: '#F3B680' },
      { id: 'saffron', hex: '#F2C86C' },
      { id: 'mimosa', hex: '#EEE495' },
      { id: 'linden', hex: '#C7DB99' },
      { id: 'rosemary', hex: '#8BC49E' },
      { id: 'waterMint', hex: '#9FE1D1' },
      { id: 'bluebell', hex: '#7CC7E4' },
      { id: 'hydrangea', hex: '#AFD1FC' },
      { id: 'bellflower', hex: '#9DB0F8' },
      { id: 'iris', hex: '#9D98F2' },
      { id: 'hyacinth', hex: '#C8BEFB' },
      { id: 'amethyst', hex: '#BD94F0' },
      { id: 'lilac', hex: '#E0B9F4' },
      { id: 'damson', hex: '#D190D4' },
      { id: 'magnolia', hex: '#F3CEE9' },
      { id: 'lilacGray', hex: '#BAB3C8' },
      { id: 'incense', hex: '#D5D2DC' },
    ],
  },
  {
    id: 'limon',
    light: {
      dark: false,
      background: '#FBF8EC',
      card: '#FFFFFF',
      text: '#2B2612',
      muted: '#6E6750',
      subtle: '#F6F1DD',
      accent: '#EDC65A',
      onAccent: '#3D3200',
      danger: '#C62F2F',
    },
    dark: {
      dark: true,
      background: '#14130C',
      card: '#1F1D14',
      text: '#F8F5E8',
      muted: '#B5AE92',
      subtle: '#343120',
      accent: '#F2DC8A',
      onAccent: '#3D3200',
      danger: '#FF7B7B',
    },
    check: {
      light: { color: '#2F5E14', onColor: '#FFFFFF' },
      dark: { color: '#A4D86C', onColor: '#0E1A12' },
    },
    baseColors: [
      'fig', 'aegean', 'mintLemon', 'oliveBranch',
      'orangePeel', 'tomato', 'pinkGrapefruit', 'sandstone',
    ],
    habitColors: [
      { id: 'pinkGrapefruit', hex: '#F9A6B5' },
      { id: 'sourCherry', hex: '#F18792' },
      { id: 'tomato', hex: '#FB8371' },
      { id: 'bloodOrange', hex: '#FCA07C' },
      { id: 'orangePeel', hex: '#FE9D4A' },
      { id: 'wildApricot', hex: '#FBC592' },
      { id: 'mango', hex: '#FFB845' },
      { id: 'amber', hex: '#DFAA47' },
      { id: 'sunflower', hex: '#FACB39' },
      { id: 'lemonPeel', hex: '#F8E54E' },
      { id: 'banana', hex: '#F9E9A3' },
      { id: 'pineapple', hex: '#E0CF73' },
      { id: 'greenLemon', hex: '#BFE255' },
      { id: 'pear', hex: '#D5E093' },
      { id: 'oliveBranch', hex: '#A7BB7A' },
      { id: 'mintLemon', hex: '#91DEBC' },
      { id: 'aegean', hex: '#80C6E1' },
      { id: 'fig', hex: '#C89DCA' },
      { id: 'sandstone', hex: '#CFBA9E' },
      { id: 'oat', hex: '#E4DAC5' },
    ],
  },
  {
    id: 'makaron',
    light: {
      dark: false,
      background: '#FFF5DD',
      card: '#FFFFFF',
      text: '#2E1F26',
      muted: '#6F5E66',
      subtle: '#F8D5DC',
      accent: '#F4C6D3',
      onAccent: '#4D1428',
      danger: '#B4233C',
    },
    dark: {
      dark: true,
      background: '#17121A',
      card: '#221B25',
      text: '#FAF1F4',
      muted: '#B9A9B2',
      subtle: '#3A2E3D',
      accent: '#F4C6D3',
      onAccent: '#4D1428',
      danger: '#FF8A8A',
    },
    check: {
      light: { color: '#2D6A45', onColor: '#FFFFFF' },
      dark: { color: '#2D6A45', onColor: '#FFFFFF' },
    },
    habitColors: [
      { id: 'roseCream', hex: '#F4C6D3' },
      { id: 'cherry', hex: '#EBA3B4' },
      { id: 'strawberrySorbet', hex: '#F8D5DC' },
      { id: 'peachy', hex: '#F8BFA9' },
      { id: 'tangerine', hex: '#F7C59F' },
      { id: 'caramel', hex: '#F2D39A' },
      { id: 'lemony', hex: '#F7EDB0' },
      { id: 'matcha', hex: '#D6DFAE' },
      { id: 'apple', hex: '#C8E6A0' },
      { id: 'pistachioCream', hex: '#CFE3BF' },
      { id: 'mintMacaron', hex: '#BDDFC9' },
      { id: 'teal', hex: '#B4E1DE' },
      { id: 'sky', hex: '#B9DCF0' },
      { id: 'blueberry', hex: '#C8D3F2' },
      { id: 'violet', hex: '#BBB4EA' },
      { id: 'lavender', hex: '#D7C8F0' },
      { id: 'blackberry', hex: '#C9A8DC' },
      { id: 'cottonCandy', hex: '#F6C4E6' },
      { id: 'hazelnut', hex: '#D2BFAE' },
      { id: 'earlGrey', hex: '#C9CDDB' },
    ],
  },
  {
    id: 'gokkusagi',
    light: {
      dark: false,
      background: '#FFFBF3',
      card: '#FFFFFF',
      text: '#2A2233',
      muted: '#6B6275',
      subtle: '#F1ECF6',
      accent: '#F8B6C8',
      onAccent: '#4D1428',
      danger: '#C62F2F',
    },
    dark: {
      dark: true,
      background: '#141219',
      card: '#1E1B25',
      text: '#F6F3FA',
      muted: '#ABA5B8',
      subtle: '#2F2B39',
      accent: '#F8B6C8',
      onAccent: '#4D1428',
      danger: '#FF7B7B',
    },
    check: {
      light: { color: '#2B7047', onColor: '#FFFFFF' },
      dark: { color: '#2B7047', onColor: '#FFFFFF' },
    },
    habitColors: [
      { id: 'sorbetPink', hex: '#F8B6C8' },
      { id: 'watermelon', hex: '#FF9FB0' },
      { id: 'coral', hex: '#FFB3A7' },
      { id: 'peachSorbet', hex: '#FFD0A8' },
      { id: 'apricot', hex: '#FFD99A' },
      { id: 'gold', hex: '#FFE07A' },
      { id: 'butterYellow', hex: '#FFF2A6' },
      { id: 'lime', hex: '#E6F79A' },
      { id: 'pistachio', hex: '#DDF0B2' },
      { id: 'kiwi', hex: '#C7EE9A' },
      { id: 'mintCream', hex: '#CBEFD8' },
      { id: 'jade', hex: '#A9E9C4' },
      { id: 'aqua', hex: '#B5E8E4' },
      { id: 'skyBlue', hex: '#BFDDFB' },
      { id: 'indigo', hex: '#C6CBF7' },
      { id: 'violet', hex: '#C3B1FF' },
      { id: 'sweetLilac', hex: '#DCC8EC' },
      { id: 'plum', hex: '#E3B0F5' },
      { id: 'orchid', hex: '#F2C2EC' },
      { id: 'fuchsia', hex: '#FFA8E0' },
    ],
  },
];

export const DEFAULT_PALETTE_ID: PaletteId = 'nane';

/** Paletin etkin dildeki adı */
export function paletteName(palette: Palette): string {
  return t(`palette.${palette.id}` as MessageKey);
}

export function getPalette(id: string | null | undefined): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

/** Onay düğmesinin renkleri: işaretliyken dolgu ve ✓ rengi. */
export function getCheckColors(palette: Palette, dark: boolean): CheckColors {
  return dark ? palette.check.dark : palette.check.light;
}

export function getTheme(id: string | null | undefined, dark: boolean): Theme {
  const p = getPalette(id);
  return dark ? p.dark : p.light;
}
