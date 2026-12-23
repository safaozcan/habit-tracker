import { LANGUAGES } from '../i18n/languages';
import { CONTACT_URL, PRIVACY_FILES, privacyUrl } from '../links';

// Projede Node tür tanımları yok; yalnızca gereken fonksiyon tanımlanır.
declare const __dirname: string;
const fs = jest.requireActual('fs') as { readFileSync(file: string, encoding: 'utf8'): string };

test.each(LANGUAGES.map(({ id }) => id))('%s: bağlantı depodaki gizlilik politikasını açar', (language) => {
  const text = fs.readFileSync(`${__dirname}/../../${PRIVACY_FILES[language]}`, 'utf8');
  // Google Play, sayfanın başlığında gizlilik politikası olduğunun yazmasını ister.
  expect(text).toMatch(/^# (Gizlilik Politikası|Privacy Policy)/);
  expect(text).toContain(CONTACT_URL);
  expect(privacyUrl(language)).toBe(
    `https://github.com/safaozcan/habit-tracker/blob/main/${PRIVACY_FILES[language]}`,
  );
});
