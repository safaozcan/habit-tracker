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

/** Hazır alışkanlıkların ve eski kayıtların renkleri; ekranda seçili paletteki karşılıkları görünür. */
export const HABIT_COLORS = [
  { id: 'purple', hex: '#6D5BD0' },
  { id: 'blue', hex: '#2F6FDB' },
  { id: 'teal', hex: '#0E8490' },
  { id: 'green', hex: '#2B8A4B' },
  { id: 'orange', hex: '#C2570C' },
  { id: 'red', hex: '#CF3B3B' },
  { id: 'pink', hex: '#C43A7E' },
  { id: 'gray', hex: '#64687A' },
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
