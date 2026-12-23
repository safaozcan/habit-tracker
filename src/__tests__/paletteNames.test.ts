import { colorName } from '../habitColors';
import { setLanguage } from '../i18n';
import { PALETTES, paletteName } from '../palettes';
import { HABIT_COLORS } from '../theme';

afterEach(() => setLanguage('tr'));

describe('palet ve renk adları', () => {
  it('Türkçe adlar eskisiyle aynı', () => {
    setLanguage('tr');
    expect(PALETTES.map(paletteName)).toEqual([
      'Nane', 'Bulut', 'Şeftali', 'Lavanta', 'Limon', 'Gül', 'Makaron', 'Gökkuşağı',
    ]);
    expect(HABIT_COLORS.map(colorName)).toEqual([
      'Mor', 'Mavi', 'Turkuaz', 'Yeşil', 'Turuncu', 'Kırmızı', 'Pembe', 'Gri',
    ]);
    const rainbow = PALETTES.find((palette) => palette.id === 'gokkusagi')?.habitColors ?? [];
    expect(rainbow.map(colorName).slice(0, 3)).toEqual(['Şerbet Pembe', 'Karpuz', 'Mercan']);
  });

  it('her palet ve renk İngilizcede de adlandırılmış, kayıtlı renk kodları değişmedi', () => {
    setLanguage('en');
    const colors = [HABIT_COLORS, ...PALETTES.map((palette) => palette.habitColors ?? [])].flat();
    for (const name of [...PALETTES.map(paletteName), ...colors.map(colorName)]) {
      expect(name).toMatch(/^[A-Z][A-Za-z ]+$/);
    }
    expect(HABIT_COLORS[0].hex).toBe('#6D5BD0');
    expect(new Set(PALETTES.map((palette) => palette.id)).size).toBe(PALETTES.length);
  });
});
