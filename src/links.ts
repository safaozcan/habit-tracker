import type { Language } from './i18n';

const REPO = 'https://github.com/safaozcan/habit-tracker';

/** Depodaki gizlilik politikası dosyaları. Mağaza sayfaları da bu adresleri kullanır; adları değişmesin. */
export const PRIVACY_FILES: Record<Language, string> = {
  tr: 'GIZLILIK.md',
  en: 'PRIVACY.md',
};

export const privacyUrl = (language: Language) => `${REPO}/blob/main/${PRIVACY_FILES[language]}`;

export const CONTACT_URL = `${REPO}/issues`;
