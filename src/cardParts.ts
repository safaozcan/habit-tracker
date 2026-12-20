export type CardPart = 'week' | 'streak' | 'today' | 'days' | 'history' | 'details';

type CardPartInfo = {
  id: CardPart;
  label: string;
  note: string;
  /** Yalnızca miktar sorulan alışkanlıkların kartında bulunur. */
  needsAmount?: boolean;
};

/** Ana ekrandaki kartta açılıp kapatılabilen bölümler, karttaki sırasıyla */
export const CARD_PARTS: CardPartInfo[] = [
  { id: 'week', label: 'Haftalık durum', note: 'Bu hafta kaç gün yapıldığı' },
  { id: 'streak', label: 'Seriler', note: '🔥 Günlük ve 🏆 haftalık seri' },
  { id: 'today', label: 'Bugünün özeti', note: 'Bugün girilen miktar ya da detay', needsAmount: true },
  { id: 'days', label: 'Son 7 gün', note: 'Gün gün yapılanlar' },
  { id: 'history', label: 'Geçmiş düğmesi', note: 'Takvimi ve grafikleri açar' },
  { id: 'details', label: 'Detay düğmesi', note: 'Miktar ya da detay girişini açar', needsAmount: true },
];
