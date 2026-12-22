import { t, type MessageKey } from './i18n';
import { PALETTES, type HabitColor, type Palette } from './palettes';
import { HABIT_COLORS, type Theme } from './theme';

/** Palette göre alışkanlık için seçilebilecek renkler */
export function getHabitColors(palette: Palette): HabitColor[] {
  return palette.habitColors ?? HABIT_COLORS;
}

/** Rengin etkin dildeki adı */
export function colorName(color: HabitColor): string {
  return t(`color.${color.id}` as MessageKey);
}

function toRgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/**
 * Alışkanlığın kayıtlı renginin seçili paletteki karşılığı. Palette yoksa kendi listesindeki
 * sırasına en yakın sıradaki renk seçilir. Yalnızca gösterim içindir; kayıtlı renk değişmez,
 * böylece eski palete dönünce ilk renk geri gelir.
 */
export function resolveHabitColor(hex: string, palette: Palette): string {
  const target = getHabitColors(palette);
  if (target.some((item) => item.hex === hex)) return hex;

  const source = [HABIT_COLORS, ...PALETTES.map(getHabitColors)].find((list) =>
    list.some((item) => item.hex === hex),
  );
  if (source) {
    const index = source.findIndex((item) => item.hex === hex);
    return target[Math.round((index / (source.length - 1)) * (target.length - 1))].hex;
  }

  // Hiçbir listede olmayan eski bir renk: gözle en yakını.
  const rgb = toRgb(hex);
  const distance = (item: HabitColor) =>
    toRgb(item.hex).reduce((sum, value, i) => sum + (value - rgb[i]) ** 2, 0);
  return target.reduce((best, item) => (distance(item) < distance(best) ? item : best)).hex;
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Renkli bir zeminin üstünde temanın hangi rengi okunuyorsa o */
export function readableOn(color: string, theme: Theme): string {
  return contrast(color, theme.text) >= contrast(color, theme.card) ? theme.text : theme.card;
}

/** a'dan b'ye doğru karışım; amount 0 ise a, 1 ise b */
function mix(a: string, b: string, amount: number): string {
  const [from, to] = [toRgb(a), toRgb(b)];
  return (
    '#' +
    from
      .map((value, i) => Math.round(value + (to[i] - value) * amount))
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('')
  );
}

export type HeatColor = { color: string; onColor: string };

/**
 * Takvimdeki yoğunluk renkleri, boştan tama 5 kademe. Paletin vurgu renginden türetilir:
 * açık temada koyulaşarak, koyu temada parlaklaşarak artar.
 */
export function getHeatColors(theme: Theme): HeatColor[] {
  const { card, text, accent, onAccent } = theme;
  const steps = theme.dark
    ? [0.24, 0.42, 0.7, 1].map((amount) => mix(card, accent, amount))
    : [mix(card, accent, 0.7), ...[0.2, 0.6, 0.9].map((amount) => mix(accent, onAccent, amount))];
  return [mix(card, text, 0.07), ...steps].map((color) => ({
    color,
    onColor: readableOn(color, theme),
  }));
}

/** Kartın üstündeki yazıları okunur bırakan en belirgin dolgu */
function getFill({ card, text, muted }: Theme, mark: string): string {
  for (let amount = 0.3; amount > 0.1; amount -= 0.02) {
    const fill = mix(card, mark, amount);
    if ([text, muted].every((color) => contrast(fill, color) >= 4.5)) return fill;
  }
  return mix(card, mark, 0.1);
}

/** Renk tonu (0-360), doygunluk ve açıklıktan (0-1) hex */
function fromHsl(hue: number, saturation: number, lightness: number): string {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const value =
      lightness -
      saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = toRgb(hex).map((value) => value / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [lightness, range] = [(max + min) / 2, max - min];
  if (range === 0) return [0, 0, lightness];
  const hue =
    max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [hue * 60, range / (1 - Math.abs(2 * lightness - 1)), lightness];
}

/** Pastel kartın dolgusu: koyu yazıyla karıştırmak çamurlaştırır, aynı tonun canlısı kullanılır. */
function getVividFill(card: string, text: string): string {
  const [hue, saturation, lightness] = toHsl(card);
  let fill = card;
  for (let step = 0.02; step < 0.4; step += 0.01) {
    const next = fromHsl(hue, Math.max(saturation, 0.7), lightness - step);
    if (contrast(next, text) < 4.5) break;
    fill = next;
    if (contrast(fill, card) >= 1.35) break;
  }
  return fill;
}

export type CardColors = {
  /** Kartın içinde kullanılacak tema */
  theme: Theme;
  /** Onay dairesi, çubuk gibi dolu işaretler ve onların üstündeki yazı */
  mark: string;
  onMark: string;
  /** Kartın içindeki emoji kutusu ve ilerleme çubuğunun boş kısmı */
  tint: string;
  track: string;
  /** Kartın günlük hedefe göre dolan kısmı */
  fill: string;
  /** Alışkanlık rengindeki kutunun, renkli olmayan bir zemindeki hâli */
  badge: string;
};

/**
 * Alışkanlık kartının renkleri. Kendi alışkanlık renkleri olan paletlerde renk kartın zeminidir
 * ve üstündeki her şey açık temanın koyu yazı rengiyle çizilir (koyu modda da).
 */
export function getCardColors(color: string, palette: Palette, theme: Theme): CardColors {
  if (!palette.habitColors) {
    return {
      theme,
      mark: color,
      onMark: readableOn(color, theme),
      tint: color + '26',
      track: color + '33',
      fill: getFill(theme, color),
      badge: color + '26',
    };
  }
  const ink = palette.light.text;
  const cardTheme = {
    ...palette.light,
    card: color,
    muted: ink,
    subtle: ink + '1F',
    accent: ink,
    onAccent: color,
  };
  return {
    theme: cardTheme,
    mark: ink,
    onMark: color,
    tint: palette.light.card + '99',
    track: ink + '26',
    fill: getVividFill(color, ink),
    badge: color,
  };
}
