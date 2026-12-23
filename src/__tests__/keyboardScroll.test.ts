import { getKeyboardScroll } from '../keyboardScroll';

// Android: sayfa tam ekran, klavyenin üst kenarı 500'de
const android = {
  inputTop: 700,
  inputHeight: 44,
  offset: 0,
  scrollTop: 100,
  scrollHeight: 700,
  sheetHeight: 800,
  screenHeight: 800,
  keyboardTop: 500,
};

test('klavyenin arkasında kalan alan boşluğuyla birlikte görünür', () => {
  // Görünen yükseklik 500 - 100 = 400
  expect(getKeyboardScroll(android)).toBe(700 + 44 + 24 - 400);
});

test('yarısı kapalı ya da klavyeye bitişik alan da kaydırılır', () => {
  expect(getKeyboardScroll({ ...android, offset: 322 })).toBe(368);
  expect(getKeyboardScroll({ ...android, offset: 344 })).toBe(368);
});

test('görünen alan kaydırılmaz', () => {
  expect(getKeyboardScroll({ ...android, offset: 368 })).toBeNull();
  expect(getKeyboardScroll({ ...android, offset: 500 })).toBeNull();
});

test('sayfa klavye için küçüldüyse sonuç değişmez', () => {
  expect(getKeyboardScroll({ ...android, scrollHeight: 400 })).toBe(368);
});

test('iPhone sayfası ekranın tepesinden başlamaz', () => {
  // Sayfa 60 aşağıdan başlar: görünen yükseklik 340
  expect(getKeyboardScroll({ ...android, sheetHeight: 740, scrollHeight: 640 })).toBe(428);
});

test('klavye yüksekliği bilinmiyorsa kaydırma alanı esas alınır', () => {
  expect(getKeyboardScroll({ ...android, keyboardTop: null })).toBe(68);
});

test('yer çok darsa alanın üstü görünür kalır', () => {
  expect(getKeyboardScroll({ ...android, keyboardTop: 130 })).toBe(700);
});
