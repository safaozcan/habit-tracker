import { setLanguage, tl } from '../i18n';
import {
  describeItems,
  getCopyDays,
  getRelevantTemplates,
  getTemplate,
  summarize,
  TEMPLATES,
  type Details,
  type Field,
  type ListField,
} from '../templates';

afterEach(() => setLanguage('tr'));

const ids = (name: string) => getRelevantTemplates(name, 'amount').map((template) => template.id);
const listField = () => getTemplate('strength').fields.find(({ kind }) => kind === 'list') as ListField;
const fieldByKey = (id: 'run' | 'reading', key: string): Field =>
  getTemplate(id).fields.find((field) => field.key === key) as Field;

describe('tür tahmini', () => {
  it('Türkçe arayüzde İngilizce adlı alışkanlık için koşu türünü önerir', () => {
    setLanguage('tr');
    expect(ids('Run')).toContain('run');
  });

  it('İngilizce arayüzde Türkçe adlı alışkanlık için koşu türünü önerir', () => {
    setLanguage('en');
    expect(ids('Koşu')).toContain('run');
  });

  it('ilgisiz adda öneri yapmaz', () => {
    expect(ids('Meditate')).toEqual([]);
  });
});

describe('İngilizce metinler', () => {
  it('koşu türünün mesafe alanının etiketi İngilizcedir', () => {
    setLanguage('en');
    expect(fieldByKey('run', 'distance')).toMatchObject({ label: 'Distance' });
    expect(getTemplate('run').label).toBe('Running');
  });

  it('dil değişince aynı şablon nesnesi yeni dili gösterir', () => {
    const run = getTemplate('run');
    setLanguage('tr');
    expect(run.label).toBe('Koşu');
    setLanguage('en');
    expect(run.label).toBe('Running');
  });

  it('hareket seçenekleri ve etiketleri dile göre gelir', () => {
    const field = listField();
    setLanguage('tr');
    expect(field.options[0]).toBe('Bench Press');
    expect(field.itemCount(3)).toBe('3 hareket');
    setLanguage('en');
    expect(field.options[0]).toBe('Bench press');
    expect(field.itemCount(1)).toBe('1 exercise');
    expect(field.itemCount(3)).toBe('3 exercises');
  });

  it('tl liste anahtarını etkin dilde döner', () => {
    setLanguage('en');
    expect(tl('template.strength.exercises.options')).toContain('Squat');
    expect(tl('template.strength.exercises.options')).toHaveLength(26);
  });
});

describe('özet metinleri', () => {
  const details: Details = {
    template: 'strength',
    values: { exercises: [{ name: 'Squat', sets: [{ reps: 10, weight: 60 }, { reps: 8 }] }] },
  };

  it('Türkçe çıktı değişmez', () => {
    expect(describeItems(details)).toEqual(['Squat: 10×60 kg, 8 tekrar']);
    expect(summarize({ template: 'run', values: { distance: 5, duration: 30 } }, 'km')).toBe('5 km · 30 dk');
  });

  it('İngilizce çıktı İngilizcedir', () => {
    setLanguage('en');
    expect(describeItems(details)).toEqual(['Squat: 10×60 kg, 8 reps']);
    expect(summarize({ template: 'run', values: { distance: 5, duration: 30 } }, 'km')).toBe('5 km · 30 min');
    expect(getTemplate('run').ratio?.format(5.5)).toBe('5:30 min/km');
  });
});

describe('şablon birimleri ve düğme metinleri', () => {
  it('önerilen birimler birim kimliğidir', () => {
    expect(getTemplate('strength').unit).toBe('kg');
    expect(getTemplate('reading').unit).toBe('page');
    expect(getTemplate('water').unit).toBe('glass');
  });

  it('geçmiş düğmeleri şablona göre: Türkçe', () => {
    expect(TEMPLATES.map((item) => [item.addLabel, item.editLabel])).toEqual([
      ['Miktar ekle', 'Miktarı düzenle'],
      ['Detay ekle', 'Detayı düzenle'],
      ['Detay ekle', 'Detayı düzenle'],
      ['Detay ekle', 'Detayı düzenle'],
      ['Miktar ekle', 'Miktarı düzenle'],
    ]);
  });

  it('geçmiş düğmeleri şablona göre: İngilizce', () => {
    setLanguage('en');
    expect(getTemplate('amount').addLabel).toBe('Add amount');
    expect(getTemplate('strength').editLabel).toBe('Edit details');
  });

  it('anahtar kelime listesinde boş öğe yok', () => {
    for (const item of TEMPLATES) expect(item.keywords.filter((word) => word === '')).toEqual([]);
  });
});

describe('gün seçerek kopyalama', () => {
  const strength = (type?: string, names: string[] = []): Details => ({
    template: 'strength',
    values: {
      ...(type && { type }),
      ...(names.length > 0 && { exercises: names.map((name) => ({ name, sets: [{ reps: 5 }] })) }),
    },
  });

  it('düzenlenen günü ve hareketsiz günleri atlar, yeniden eskiye sıralar', () => {
    const days = getCopyDays(
      {
        '2026-12-15': strength('Push', ['Dips']),
        '2026-12-20': strength(undefined, ['Squat']),
        '2026-12-21': strength('Pull'),
        '2026-12-22': strength('Pull', ['Deadlift']),
      },
      getTemplate('strength'),
      listField(),
      '2026-12-22',
    );
    expect(days.map(({ day, type }) => [day, type])).toEqual([
      ['2026-12-20', undefined],
      ['2026-12-15', 'Push'],
    ]);
  });
});
