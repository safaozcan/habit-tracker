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
// Her paletin kendi zemini ve kendi renk ailesi vardır; paletler ancak böyle birbirinden ayrılır. Renkler tona göre
// sıralıdır; palet değişince alışkanlığın rengi aynı sıradaki karşılığına geçer.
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
   * böylece hazır alışkanlıklar paletin birbirinden en ayrı renklerini alır. Yoksa (Makaron) renkler palete eşit dağılır.
   */
  baseColors?: string[];
};

/** Gece teması açık görünümde de koyudur. */
const NIGHT: Theme = {
  dark: true,
  background: '#111230',
  card: '#202343',
  text: '#F2F3FC',
  muted: '#B9BCD1',
  subtle: '#313457',
  accent: '#B1B7FD',
  onAccent: '#202148',
  danger: '#FF9A9A',
};

export const PALETTES: Palette[] = [
  {
    id: 'nane',
    light: {
      dark: false,
      background: '#C2F4DA',
      card: '#F2FDF7',
      text: '#05261A',
      muted: '#37584A',
      subtle: '#D8F5E5',
      accent: '#63D99B',
      onAccent: '#002F1A',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#032A1D',
      card: '#173C2E',
      text: '#ECF6F1',
      muted: '#ADC4B9',
      subtle: '#2B4F40',
      accent: '#63D99B',
      onAccent: '#002F1A',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#14512F', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    baseColors: [
      'keyLime', 'freshMint', 'seafoam', 'mossyLake',
      'limeCream', 'sprout', 'ivy', 'eucalyptus',
    ],
    habitColors: [
      { id: 'limeCream', hex: '#F6FBD2' },
      { id: 'linden', hex: '#E0E5B1' },
      { id: 'pear', hex: '#D2D88D' },
      { id: 'keyLime', hex: '#C6EC67' },
      { id: 'sprout', hex: '#9BD86A' },
      { id: 'greenGrape', hex: '#99C658' },
      { id: 'fern', hex: '#86BA28' },
      { id: 'mintLeaf', hex: '#ACE1AF' },
      { id: 'basil', hex: '#91D796' },
      { id: 'clover', hex: '#75CC7C' },
      { id: 'meadow', hex: '#54C162' },
      { id: 'freshMint', hex: '#5FD693' },
      { id: 'ivy', hex: '#55B083' },
      { id: 'waterMint', hex: '#7CD9AE' },
      { id: 'eucalyptus', hex: '#7CC4B0' },
      { id: 'emerald', hex: '#04C489' },
      { id: 'seafoam', hex: '#93EAD6' },
      { id: 'lagoon', hex: '#6ED8C7' },
      { id: 'seaGreen', hex: '#37CEBA' },
      { id: 'mossyLake', hex: '#35BFA2' },
    ],
  },
  {
    id: 'bulut',
    light: {
      dark: false,
      background: '#C1E5FE',
      card: '#F5FBFF',
      text: '#102034',
      muted: '#3F5168',
      subtle: '#D3EAFA',
      accent: '#6EC5FC',
      onAccent: '#002A40',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#0C2641',
      card: '#1E3855',
      text: '#EEF4FC',
      muted: '#B1BFD1',
      subtle: '#304B69',
      accent: '#6EC5FC',
      onAccent: '#002A40',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#14512F', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    baseColors: [
      'northWind', 'skyBlue', 'cornflower', 'icyBlue',
      'whiteCloud', 'rainCloud', 'dusk', 'turquoiseBay',
    ],
    habitColors: [
      { id: 'shallowWater', hex: '#7DD4D3' },
      { id: 'turquoiseBay', hex: '#5FC9CB' },
      { id: 'lagoon', hex: '#07BEBE' },
      { id: 'glacier', hex: '#D7F5FC' },
      { id: 'icyBlue', hex: '#7FE0EE' },
      { id: 'breeze', hex: '#64D4EE' },
      { id: 'tropicalSea', hex: '#18C9E9' },
      { id: 'waterfall', hex: '#00BAD8' },
      { id: 'whiteCloud', hex: '#F8FCFF' },
      { id: 'clearSky', hex: '#78CEFE' },
      { id: 'skyBlue', hex: '#5BB8F5' },
      { id: 'summerSky', hex: '#01B3F8' },
      { id: 'babyBlue', hex: '#B0D5FE' },
      { id: 'rainCloud', hex: '#8DADC9' },
      { id: 'ocean', hex: '#5CAAFE' },
      { id: 'cornflower', hex: '#5C9BEA' },
      { id: 'morningMist', hex: '#ABC0FF' },
      { id: 'northWind', hex: '#9DB4F7' },
      { id: 'eveningBlue', hex: '#84A0FE' },
      { id: 'dusk', hex: '#E0DAFF' },
    ],
  },
  {
    id: 'gece',
    light: NIGHT,
    dark: NIGHT,
    check: {
      light: { color: '#A8E6BF', onColor: '#0F2A1B' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    darkCards: true,
    baseColors: [
      'petrol', 'indigo', 'moonShadow', 'cobalt',
      'blackberry', 'pomegranate', 'amethyst', 'pine',
    ],
    habitColors: [
      { id: 'pomegranate', hex: '#B02A5B' },
      { id: 'pine', hex: '#1A7558' },
      { id: 'petrol', hex: '#0F6E7C' },
      { id: 'deepSea', hex: '#045E66' },
      { id: 'deepTeal', hex: '#004D54' },
      { id: 'darkLake', hex: '#013D43' },
      { id: 'nightSea', hex: '#005884' },
      { id: 'cobalt', hex: '#2456C4' },
      { id: 'midnight', hex: '#3049A3' },
      { id: 'navy', hex: '#172880' },
      { id: 'indigo', hex: '#5B3FD0' },
      { id: 'moonShadow', hex: '#3D4180' },
      { id: 'ink', hex: '#5B399D' },
      { id: 'darkViolet', hex: '#3F157A' },
      { id: 'amethyst', hex: '#7A46B8' },
      { id: 'aubergine', hex: '#681B6E' },
      { id: 'blackberry', hex: '#8E2A7B' },
      { id: 'wine', hex: '#8A2656' },
      { id: 'blackCherry', hex: '#781347' },
      { id: 'mulberry', hex: '#650039' },
    ],
  },
  {
    id: 'toprak',
    light: {
      dark: false,
      background: '#EBD1B3',
      card: '#FEF9F3',
      text: '#2F1908',
      muted: '#634938',
      subtle: '#E9DAC7',
      accent: '#E7885D',
      onAccent: '#411904',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#2F1D11',
      card: '#412E21',
      text: '#FAF2EC',
      muted: '#CEB9AC',
      subtle: '#544033',
      accent: '#E7885D',
      onAccent: '#411904',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#14512F', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    baseColors: [
      'olive', 'terracotta', 'clay', 'mustard',
      'limestone', 'leather', 'moss', 'driedRose',
    ],
    habitColors: [
      { id: 'rosyClay', hex: '#FBBFC0' },
      { id: 'desertRose', hex: '#F7ABAD' },
      { id: 'driedRose', hex: '#E79BA6' },
      { id: 'redSoil', hex: '#ED8287' },
      { id: 'seashell', hex: '#FFD5CC' },
      { id: 'brick', hex: '#FD7860' },
      { id: 'clay', hex: '#F3AF8E' },
      { id: 'amber', hex: '#FC9760' },
      { id: 'rust', hex: '#F8803A' },
      { id: 'terracotta', hex: '#E48058' },
      { id: 'leather', hex: '#C9906F' },
      { id: 'limestone', hex: '#F8EED7' },
      { id: 'wheat', hex: '#DCBF78' },
      { id: 'mustard', hex: '#DDA947' },
      { id: 'dryGrass', hex: '#D1D6A5' },
      { id: 'olive', hex: '#AFB262' },
      { id: 'lichen', hex: '#D9E4CE' },
      { id: 'sage', hex: '#B6CBA2' },
      { id: 'oliveBranch', hex: '#A5BE8C' },
      { id: 'moss', hex: '#93A77E' },
    ],
  },
  {
    id: 'lavanta',
    light: {
      dark: false,
      background: '#E5D6FF',
      card: '#FBF9FF',
      text: '#221A32',
      muted: '#534B66',
      subtle: '#E9DFFA',
      accent: '#BF9BFC',
      onAccent: '#2C1D43',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#2A1942',
      card: '#3C2B56',
      text: '#F4F2FB',
      muted: '#C0BACF',
      subtle: '#4E3E6A',
      accent: '#BF9BFC',
      onAccent: '#2C1D43',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#14512F', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    baseColors: [
      'cyclamen', 'lavender', 'orchid', 'bellflower',
      'jasmine', 'cherryBlossom', 'hyacinth', 'camellia',
    ],
    habitColors: [
      { id: 'petal', hex: '#FFD2DB' },
      { id: 'peony', hex: '#FCBDCA' },
      { id: 'camellia', hex: '#F7A0B4' },
      { id: 'geranium', hex: '#EE7E9A' },
      { id: 'hydrangea', hex: '#C9CCFF' },
      { id: 'bellflower', hex: '#9AA5FB' },
      { id: 'iris', hex: '#9999FE' },
      { id: 'hyacinth', hex: '#C6B2FF' },
      { id: 'wisteria', hex: '#C29FFE' },
      { id: 'lavender', hex: '#B18CF5' },
      { id: 'jasmine', hex: '#FCF6FF' },
      { id: 'magnolia', hex: '#FAE7FF' },
      { id: 'lilac', hex: '#EEBDF9' },
      { id: 'crocus', hex: '#E7A7F5' },
      { id: 'orchid', hex: '#D58AE8' },
      { id: 'thistle', hex: '#D87BED' },
      { id: 'cherryBlossom', hex: '#FFC4E9' },
      { id: 'carnation', hex: '#F8A3D8' },
      { id: 'cyclamen', hex: '#F08CCB' },
      { id: 'fuchsia', hex: '#EE74C5' },
    ],
  },
  {
    id: 'limon',
    light: {
      dark: false,
      background: '#FFF089',
      card: '#FCFBF0',
      text: '#281E03',
      muted: '#594F33',
      subtle: '#FFF6B7',
      accent: '#FEA91E',
      onAccent: '#382100',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#2D2605',
      card: '#3F3818',
      text: '#F6F3EB',
      muted: '#C5BDA8',
      subtle: '#514B2A',
      accent: '#FEA91E',
      onAccent: '#382100',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#14512F', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    baseColors: [
      'greenLemon', 'mango', 'lime', 'grapefruit',
      'lemonBlossom', 'sunflower', 'pinkGrapefruit', 'lemonPeel',
    ],
    habitColors: [
      { id: 'peachSorbet', hex: '#FFD5C8' },
      { id: 'pinkGrapefruit', hex: '#FFBBA6' },
      { id: 'peach', hex: '#FEAA90' },
      { id: 'grapefruit', hex: '#FF9273' },
      { id: 'bloodOrange', hex: '#FC7B53' },
      { id: 'melon', hex: '#FEAE6E' },
      { id: 'orangePeel', hex: '#F48501' },
      { id: 'wildApricot', hex: '#FCDAA9' },
      { id: 'mango', hex: '#FFA733' },
      { id: 'sunflower', hex: '#FFC61A' },
      { id: 'lemonBlossom', hex: '#FFFDF2' },
      { id: 'lemonCream', hex: '#F9EECE' },
      { id: 'lemonPeel', hex: '#F2DD45' },
      { id: 'pineapple', hex: '#EBCF79' },
      { id: 'greenLemon', hex: '#B8DC3E' },
      { id: 'cucumber', hex: '#D0E9C3' },
      { id: 'greenApple', hex: '#BADEA7' },
      { id: 'kiwi', hex: '#A4D28B' },
      { id: 'lime', hex: '#8FCD62' },
      { id: 'lemonLeaf', hex: '#79BB4E' },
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
      background: '#FFFFFF',
      card: '#F4F4F7',
      text: '#231A31',
      muted: '#534A65',
      subtle: '#E6E6EC',
      accent: '#FF92C7',
      onAccent: '#3E162B',
      danger: '#B3261E',
    },
    dark: {
      dark: true,
      background: '#0F0F0F',
      card: '#1F1F1F',
      text: '#F4F2FB',
      muted: '#C0BACF',
      subtle: '#303030',
      accent: '#FF92C7',
      onAccent: '#3E162B',
      danger: '#FF9A9A',
    },
    check: {
      light: { color: '#14512F', onColor: '#FFFFFF' },
      dark: { color: '#A8E6BF', onColor: '#0F2A1B' },
    },
    baseColors: [
      'gold', 'watermelon', 'violet', 'apple',
      'tangerine', 'skyBlue', 'turquoise', 'fuchsia',
    ],
    habitColors: [
      { id: 'candyPink', hex: '#FEA2B7' },
      { id: 'watermelon', hex: '#FF7070' },
      { id: 'apricot', hex: '#FFC898' },
      { id: 'tangerine', hex: '#FF9F40' },
      { id: 'vanilla', hex: '#FFEDC0' },
      { id: 'gold', hex: '#FFD23F' },
      { id: 'butterYellow', hex: '#FFF28C' },
      { id: 'lime', hex: '#C2FE7E' },
      { id: 'kiwi', hex: '#ACE767' },
      { id: 'apple', hex: '#6FDB6F' },
      { id: 'aqua', hex: '#19FECE' },
      { id: 'jade', hex: '#0BE4B8' },
      { id: 'turquoise', hex: '#35CFC9' },
      { id: 'sky', hex: '#86E0FE' },
      { id: 'poolBlue', hex: '#00CEFD' },
      { id: 'skyBlue', hex: '#55B2FF' },
      { id: 'sweetLilac', hex: '#C6B3FF' },
      { id: 'violet', hex: '#A58BFF' },
      { id: 'orchid', hex: '#E08AF3' },
      { id: 'fuchsia', hex: '#FF7EC8' },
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
