import { setLanguage, tl } from '../i18n';
import {
  describeItems,
  getCopyDays,
  getDayRatio,
  getFields,
  getRelevantTemplates,
  getTemplate,
  getTotal,
  parseClock,
  parseDraft,
  toDraft,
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
    expect(ids('Make bed')).toEqual([]);
  });

  it('su türü seçili olsa da önerilmez; tek alanı miktarla aynıdır', () => {
    const selected = (name: string) => getRelevantTemplates(name, 'water').map(({ id }) => id);
    expect(ids('Su iç')).toEqual([]);
    expect(selected('Su iç')).toEqual([]);
    expect(selected('Drink water')).toEqual([]);
    expect(selected('Su iç ve koş')).toEqual(['amount', 'run']);
    // Eski kayıtlar için tanımı durur.
    expect(getTemplate('water').id).toBe('water');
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
      ['Detay ekle', 'Detayı düzenle'],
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

describe('süre ve yürüyüş alanları', () => {
  const run = getTemplate('run');
  const walk = getTemplate('walk');

  it('saniyeli süre yazıldığı gibi geri gelir', () => {
    const values = parseDraft(run, { distance: '6', duration: '32:07', type: 'Tempolu' });
    expect(values).toMatchObject({ distance: 6, type: 'Tempolu' });
    expect(toDraft(run, values!, 0, 'km').duration).toBe('32:07');
    expect(summarize({ template: 'run', values: values! }, 'km')).toBe('6 km · 32:07 dk · Tempolu');
    expect(getDayRatio(run, values!, 'km')).toBe('Ortalama tempo 5:21 dk/km');
  });

  it('eski ondalıklı süre korunur, saniyesiz süre sade kalır', () => {
    expect(toDraft(run, { duration: 32.5 }, 0, 'km').duration).toBe('32:30');
    expect(toDraft(run, { duration: 30 }, 0, 'km').duration).toBe('30');
    expect(parseDraft(run, { distance: '', duration: '32,5', type: '' })).toEqual({ duration: 32.5 });
    expect(parseDraft(run, { distance: '', duration: ':45', type: '' })).toEqual({ duration: 0.75 });
  });

  it('hatalı süre kaydedilmez', () => {
    for (const duration of ['32:60', '32,5:10', '1:2:3', 'x']) {
      expect(parseDraft(run, { distance: '', duration, type: '' })).toBeNull();
    }
  });

  it('yürüyüşün toplamı ve ilk alanı alışkanlığın birimidir', () => {
    const values = { duration: 87, distance: 7.5, steps: 10300 };
    expect(getTotal(walk, values, 'minute')).toBe(87);
    expect(getTotal(walk, values, 'km')).toBe(7.5);
    expect(getTotal(walk, values, 'adım')).toBe(10300);
    expect(getFields(walk, 'step').map(({ key }) => key)).toEqual(['steps', 'duration', 'distance']);
    expect(summarize({ template: 'walk', values }, 'step')).toBe('10.300 adım · 87 dk · 7,5 km');
  });

  it('detaysız eski miktar birimin alanına dolar', () => {
    expect(toDraft(walk, undefined, 8000, 'step')).toEqual({ duration: '', distance: '', steps: '8.000' });
    expect(toDraft(walk, undefined, 30, 'dakika')).toEqual({ duration: '30', distance: '', steps: '' });
  });
});

describe('ders alanları', () => {
  const study = getTemplate('study');

  it('verim puanı sayı olarak saklanır ve geri gelir', () => {
    const draft = { duration: '45', subject: ' Fizik ', type: 'Tekrar', focus: '4' };
    const values = parseDraft(study, draft);
    expect(values).toEqual({ duration: 45, subject: 'Fizik', type: 'Tekrar', focus: 4 });
    expect(toDraft(study, values!, 0, 'minute')).toMatchObject({ subject: 'Fizik', focus: '4' });
    expect(summarize({ template: 'study', values: values! }, 'minute')).toBe(
      '45 dakika · Fizik · Tekrar · Verim 4/5',
    );
    expect(getTotal(study, values!, 'minute')).toBe(45);
  });

  it('verim seçilmediyse yazılmaz', () => {
    expect(parseDraft(study, { duration: '45', subject: '', type: '', focus: '' })).toEqual({ duration: 45 });
  });

  it('ders ve müzik adlarında önerilir', () => {
    expect(ids('Ders çalış')).toContain('study');
    expect(ids('Enstrüman çal')).toContain('study');
    expect(ids('Su iç')).not.toContain('study');
  });

  it('şınav, sınav sayılmaz; Türkçe harfsiz yazım yine tanınır', () => {
    expect(ids('Şınav çek')).toEqual([]);
    expect(ids('ŞINAV ÇEK')).toEqual([]);
    expect(ids('Sınav hazırlığı')).toContain('study');
    expect(ids('sinav hazirligi')).toContain('study');
    expect(ids('Kosu')).toContain('run');
  });
});

describe('uyku alanları', () => {
  const sleep = getTemplate('sleep');
  const draft = { bed: '', wake: '', hours: '', quality: '' };

  it('süre saatlerden hesaplanır, gece yarısını aşar', () => {
    const values = parseDraft(sleep, { ...draft, bed: '23:30', wake: '6:50', quality: '4' });
    expect(values).toEqual({ bed: '23:30', wake: '06:50', hours: 7.33, quality: 4 });
    expect(getTotal(sleep, values!, 'hour')).toBe(7.33);
    expect(summarize({ template: 'sleep', values: values! }, 'hour')).toBe(
      '23:30 – 06:50 · 7 sa 20 dk · Kalite 4/5',
    );
  });

  it('elle yazılan süre yalnızca iki saat birden girilmediyse geçerlidir', () => {
    expect(parseDraft(sleep, { ...draft, hours: '7,5' })).toEqual({ hours: 7.5 });
    const values = parseDraft(sleep, { ...draft, bed: '23', hours: '8' });
    expect(values).toEqual({ bed: '23:00', hours: 8 });
    expect(summarize({ template: 'sleep', values: values! }, 'hour')).toBe('Yatış saati 23:00 · 8 sa');
    expect(parseDraft(sleep, { ...draft, bed: '00:15', wake: '08:15', hours: 'x' })).toMatchObject({ hours: 8 });
  });

  it('hatalı saat kaydedilmez', () => {
    expect(['24:00', '7:60', 'x', ':30'].map(parseClock)).toEqual([null, null, null, null]);
    expect(['', ':', '7', '7:', '7:5'].map(parseClock)).toEqual([undefined, undefined, '07:00', '07:00', '07:05']);
    expect(parseDraft(sleep, { ...draft, bed: '25:00' })).toBeNull();
  });
});

test('meditasyonun özeti kısa adlarla yazılır', () => {
  const values = parseDraft(getTemplate('meditation'), { duration: '15', type: 'Nefes', before: '2', after: '4' });
  expect(summarize({ template: 'meditation', values: values! }, 'minute')).toBe(
    '15 dakika · Nefes · Önce 2/5 · Sonra 4/5',
  );
  expect(ids('Meditasyon yap')).toEqual(['amount', 'meditation']);
});
