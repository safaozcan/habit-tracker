import type { Theme } from './theme';

// Kullanıcının seçebileceği pastel renk paletleri.
// Her palet, mevcut Theme tipiyle birebir aynı alanlara sahip bir açık ve bir koyu tema içerir.
// Kontrast (WCAG): metin/zemin ≥ 7:1, muted/kart ≥ 4.5:1, onAccent/accent ≥ 4.5:1, danger/kart ≥ 4.5:1.
// Not: Açık modda accent pastel olduğu için üzerine her zaman onAccent (koyu) yazılmalı;
// accent'i açık zeminde metin rengi olarak kullanma, okunmaz.
//
// habitColors (yalnızca Makaron ve Gökkuşağı): bu paletler seçiliyken alışkanlık renkleri
// HABIT_COLORS yerine bunlardan gelir. Bu renkler çok açık olduğu için kartın ZEMİNİ olarak
// kullanılmalı; üzerindeki yazı, ikon ve halka light.text rengiyle (koyu) çizilmeli.
// Beyaz kart üzerinde ince çizgi/halka rengi olarak kullanılırsa görünmez.
//
// check: Ana sayfadaki kartların onay düğmesi işaretlendiğinde bu yeşille dolar, ✓ onColor ile çizilir.
// Yeşiller kartın zeminine (beyaz/koyu kart ya da pastel alışkanlık rengi) karşı ≥ 3:1, ✓ ise ≥ 4.5:1.

export type PaletteId = 'nane' | 'bulut' | 'seftali' | 'lavanta' | 'limon' | 'gul' | 'makaron' | 'gokkusagi';

export type HabitColor = { name: string; hex: string };

/** Ana sayfadaki kartların onay (tik) düğmesi: işaretlendiğinde dolgu rengi ve üstündeki ✓ rengi. */
export type CheckColors = { color: string; onColor: string };

export type Palette = {
  id: PaletteId;
  name: string;
  light: Theme;
  dark: Theme;
  /** Onay düğmesinin yeşili; açık ve koyu mod için ayrı. */
  check: { light: CheckColors; dark: CheckColors };
  habitColors?: HabitColor[];
};

export const PALETTES: Palette[] = [
  {
    id: 'nane',
    name: 'Nane',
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
      light: { color: '#1D8452', onColor: '#FFFFFF' },
      dark: { color: '#6FD49B', onColor: '#0E1A12' },
    },
  },
  {
    id: 'bulut',
    name: 'Bulut',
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
      light: { color: '#1B8460', onColor: '#FFFFFF' },
      dark: { color: '#6CD3A9', onColor: '#0E1A12' },
    },
  },
  {
    id: 'seftali',
    name: 'Şeftali',
    light: {
      dark: false,
      background: '#FCF4EF',
      card: '#FFFFFF',
      text: '#33201A',
      muted: '#78625A',
      subtle: '#F6E2D8',
      accent: '#F7B89A',
      onAccent: '#4A2010',
      danger: '#B4233C',
    },
    dark: {
      dark: true,
      background: '#18110E',
      card: '#231915',
      text: '#FAF0EB',
      muted: '#BFA89E',
      subtle: '#3A2A23',
      accent: '#F8C1A6',
      onAccent: '#4A2010',
      danger: '#FF7B9A',
    },
    check: {
      light: { color: '#3A8438', onColor: '#FFFFFF' },
      dark: { color: '#8DD47E', onColor: '#0E1A12' },
    },
  },
  {
    id: 'lavanta',
    name: 'Lavanta',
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
      light: { color: '#268165', onColor: '#FFFFFF' },
      dark: { color: '#7AD7B2', onColor: '#0E1A12' },
    },
  },
  {
    id: 'limon',
    name: 'Limon',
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
      light: { color: '#44831E', onColor: '#FFFFFF' },
      dark: { color: '#A4D86C', onColor: '#0E1A12' },
    },
  },
  {
    id: 'gul',
    name: 'Gül',
    light: {
      dark: false,
      background: '#FCF2F5',
      card: '#FFFFFF',
      text: '#33171F',
      muted: '#7A5C65',
      subtle: '#F6DFE6',
      accent: '#F3AFC4',
      onAccent: '#4D1428',
      danger: '#B4233C',
    },
    dark: {
      dark: true,
      background: '#170F12',
      card: '#22181C',
      text: '#FAEFF3',
      muted: '#BFA3AD',
      subtle: '#3A2830',
      accent: '#F5BACD',
      onAccent: '#4D1428',
      danger: '#FF8A8A',
    },
    check: {
      light: { color: '#298454', onColor: '#FFFFFF' },
      dark: { color: '#7FD6A2', onColor: '#0E1A12' },
    },
  },
  {
    id: 'makaron',
    name: 'Makaron',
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
      { name: 'Gül Kreması', hex: '#F4C6D3' },
      { name: 'Kiraz', hex: '#EBA3B4' },
      { name: 'Çilek Şerbeti', hex: '#F8D5DC' },
      { name: 'Şeftalili', hex: '#F8BFA9' },
      { name: 'Mandalina', hex: '#F7C59F' },
      { name: 'Karamel', hex: '#F2D39A' },
      { name: 'Limonlu', hex: '#F7EDB0' },
      { name: 'Matcha', hex: '#D6DFAE' },
      { name: 'Elma', hex: '#C8E6A0' },
      { name: 'Fıstık Kreması', hex: '#CFE3BF' },
      { name: 'Naneli Makaron', hex: '#BDDFC9' },
      { name: 'Turkuaz', hex: '#B4E1DE' },
      { name: 'Gökyüzü', hex: '#B9DCF0' },
      { name: 'Yaban Mersini', hex: '#C8D3F2' },
      { name: 'Menekşe', hex: '#BBB4EA' },
      { name: 'Lavanta', hex: '#D7C8F0' },
      { name: 'Böğürtlen', hex: '#C9A8DC' },
      { name: 'Pamuk Şeker', hex: '#F6C4E6' },
      { name: 'Fındık', hex: '#D2BFAE' },
      { name: 'Earl Grey', hex: '#C9CDDB' },
    ],
  },
  {
    id: 'gokkusagi',
    name: 'Gökkuşağı',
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
      { name: 'Şerbet Pembe', hex: '#F8B6C8' },
      { name: 'Karpuz', hex: '#FF9FB0' },
      { name: 'Mercan', hex: '#FFB3A7' },
      { name: 'Şeftali Şerbeti', hex: '#FFD0A8' },
      { name: 'Kayısı', hex: '#FFD99A' },
      { name: 'Altın', hex: '#FFE07A' },
      { name: 'Tereyağı Sarısı', hex: '#FFF2A6' },
      { name: 'Lime', hex: '#E6F79A' },
      { name: 'Fıstık Yeşili', hex: '#DDF0B2' },
      { name: 'Kivi', hex: '#C7EE9A' },
      { name: 'Nane Kreması', hex: '#CBEFD8' },
      { name: 'Yeşim', hex: '#A9E9C4' },
      { name: 'Su Yeşili', hex: '#B5E8E4' },
      { name: 'Gökyüzü Mavisi', hex: '#BFDDFB' },
      { name: 'Çivit Mavisi', hex: '#C6CBF7' },
      { name: 'Menekşe', hex: '#C3B1FF' },
      { name: 'Tatlı Leylak', hex: '#DCC8EC' },
      { name: 'Erik', hex: '#E3B0F5' },
      { name: 'Orkide', hex: '#F2C2EC' },
      { name: 'Fuşya', hex: '#FFA8E0' },
    ],
  },
];

export const DEFAULT_PALETTE_ID: PaletteId = 'nane';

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
