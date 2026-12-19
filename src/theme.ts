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

export const lightTheme: Theme = {
  dark: false,
  background: '#F5F5F7',
  card: '#FFFFFF',
  text: '#17171C',
  muted: '#666673',
  subtle: '#E8E8ED',
  accent: '#17171C',
  onAccent: '#FFFFFF',
  danger: '#C62F2F',
};

export const darkTheme: Theme = {
  dark: true,
  background: '#0F0F13',
  card: '#1B1B21',
  text: '#F4F4F7',
  muted: '#A0A0AD',
  subtle: '#2C2C35',
  accent: '#F4F4F7',
  onAccent: '#17171C',
  danger: '#FF7B7B',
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
