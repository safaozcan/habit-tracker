import { t } from './i18n';

export type CardPart = 'week' | 'streak' | 'today' | 'days';

/** Ana ekrandaki kartlarda açılıp kapatılabilen bölümler, karttaki sırasıyla. Metinler dile göre okunur. */
export const CARD_PARTS: { id: CardPart; label: string; note: string }[] = [
  {
    id: 'week',
    get label() {
      return t('cardPart.week.label');
    },
    get note() {
      return t('cardPart.week.note');
    },
  },
  {
    id: 'streak',
    get label() {
      return t('cardPart.streak.label');
    },
    get note() {
      return t('cardPart.streak.note');
    },
  },
  {
    id: 'today',
    get label() {
      return t('cardPart.today.label');
    },
    get note() {
      return t('cardPart.today.note');
    },
  },
  {
    id: 'days',
    get label() {
      return t('cardPart.days.label');
    },
    get note() {
      return t('cardPart.days.note');
    },
  },
];
