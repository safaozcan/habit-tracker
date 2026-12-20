export type Theme = {
  dark: boolean;
  background: string;
  card: string;
  text: string;
  muted: string;
  subtle: string;
  accent: string;
  onAccent: string;
  danger: string;
};

export const HABIT_COLORS = [
  { name: 'Mor', hex: '#6D5BD0' },
  { name: 'Mavi', hex: '#2F6FDB' },
  { name: 'Turkuaz', hex: '#0E8490' },
  { name: 'Yeşil', hex: '#2B8A4B' },
  { name: 'Turuncu', hex: '#C2570C' },
  { name: 'Kırmızı', hex: '#CF3B3B' },
  { name: 'Pembe', hex: '#C43A7E' },
  { name: 'Gri', hex: '#64687A' },
];

export const HABIT_EMOJIS = [
  '💧',
  '🏃',
  '📚',
  '🧘',
  '💪',
  '😴',
  '🥗',
  '🍎',
  '💊',
  '🦷',
  '🚶',
  '🚴',
  '✍️',
  '🎸',
  '🎨',
  '💻',
  '🌱',
  '🧹',
  '💰',
  '📵',
  '🚭',
  '🗣️',
  '❤️',
  '⭐',
];

export const HABIT_UNITS = [
  'adet',
  'kez',
  'dakika',
  'saat',
  'metre',
  'km',
  'adım',
  'kilo',
  'gram',
  'litre',
  'bardak',
  'sayfa',
];
