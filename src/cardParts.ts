export type CardPart = 'week' | 'streak' | 'today' | 'days' | 'history' | 'details';

/** Ana ekrandaki kartlarda açılıp kapatılabilen bölümler, karttaki sırasıyla */
export const CARD_PARTS: { id: CardPart; label: string; note: string }[] = [
  { id: 'week', label: 'Haftalık durum', note: 'Bu hafta kaç gün yapıldığı' },
  { id: 'streak', label: 'Seriler', note: '🔥 Günlük ve 🏆 haftalık seri' },
  { id: 'today', label: 'Günün özeti', note: 'Seçili günde girilen miktar ya da detay' },
  { id: 'days', label: 'Son 7 gün', note: 'Gün gün yapılanlar' },
  { id: 'history', label: 'Geçmiş düğmesi', note: 'Takvimi ve grafikleri açar' },
  { id: 'details', label: 'Detay düğmesi', note: 'Miktar sorulan alışkanlıklarda detay girişini açar' },
];
