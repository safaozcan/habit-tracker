import { formatAmount, parseAmount } from './amount';
import { allLanguages, allMessages, listIn, t, tl, tp, type Language, type ListKey, type MessageKey } from './i18n';
import { formatDuration } from './duration';
import { fold } from './presets';
import { unitId, unitLabel, type UnitId } from './units';

/**
 * Alışkanlık türüne göre gün sonunda girilebilen detaylar.
 * Yeni tür eklemek için TEMPLATES'e bir kayıt eklemek yeterli; detay ekranı, kart özeti ve
 * geçmiş sayfası alanları buradan okur.
 */
export type TemplateId = 'amount' | 'strength' | 'run' | 'walk' | 'reading' | 'water' | 'study' | 'sleep' | 'meditation' | 'savings';

type NumberField = {
  kind: 'number';
  key: string;
  label: string;
  /** Grafiğin başlığı; boşsa `label` */
  chartLabel?: string;
  /** Boşsa alışkanlığın kendi birimi kullanılır. */
  unit?: string;
  integer?: boolean;
  /** Yalnızca liste satırlarında anlamlı: boş bırakılabilir. Liste dışındaki alanlar hep isteğe bağlı. */
  optional?: boolean;
  /** Günün toplamı bu alandır; detaysız eski miktarlar da buraya dolar. */
  primary?: boolean;
  /** Alışkanlığın birimi buysa günün toplamı bu alandır (bkz. `Template.units`). */
  primaryUnit?: UnitId;
  /** Dakika ve saniye olarak girilir: "32:06"; dakika olarak saklanır. */
  time?: boolean;
  /** Bu iki saat alanı girildiyse değer aralarındaki süredir (saat cinsinden) ve elle yazılmaz. */
  between?: [start: string, end: string];
};

/** Günün saati; "23:30" olarak saklanır. */
type ClockField = { kind: 'clock'; key: string; label: string };

type TextField = {
  kind: 'text';
  key: string;
  label: string;
  placeholder?: string;
  /** Miktarın bu metne göre dağılımını gösteren grafiğin başlığı */
  groupLabel: string;
  /** Hazır seçenekler. Varsa seçim düğmeleriyle yapılır; başka bir metin de yazılabilir. */
  options?: string[];
};

/** 1-5 arası puan; yüzlerle seçilir ve isteğe bağlıdır. */
type RatingField = {
  kind: 'rating';
  key: string;
  label: string;
  /** Özet satırında ve grafiklerde; boşsa `label` */
  shortLabel?: string;
};

export type ListField = {
  kind: 'list';
  key: string;
  /** Küçük harfle, tekil: "hareket" */
  itemLabel: string;
  /** Sayıyla birlikte, dilin çoğul kuralına göre: "3 hareket" */
  itemCount: (count: number) => string;
  /** Öğe adı için hazır seçenekler; listede olmayan ad da yazılabilir. */
  options: string[];
  /** Öğenin alt satırları, örn. hareketin setleri. Önce kaç tane olduğu sorulur. */
  rows: { key: string; label: string; countLabel: string; max: number; fields: NumberField[] };
  copyLabel: string;
  rowTotal: (row: Row) => number;
  describeRows: (rows: Row[]) => string;
  /** Günlük toplam grafiğinin başlığı */
  totalLabel: string;
  /** Öğe bazında gelişim grafiğinin başlığı */
  progressLabel: string;
};

export type Field = NumberField | TextField | RatingField | ClockField | ListField;

export type Row = Record<string, number>;
/** `name` öğenin adı, diğer anahtar (örn. "sets") alt satırlarıdır. */
export type Item = { name: string; [rowsKey: string]: string | Row[] };
export type Values = Record<string, number | string | Item[]>;
export type Details = { template: TemplateId; values: Values };

export type Template = {
  id: TemplateId;
  /** Formdaki "Detay türü" seçeneği */
  label: string;
  /** Geçmiş sayfasındaki düğmeler: "Detay ekle" / "Detayı düzenle" */
  addLabel: string;
  editLabel: string;
  /** Seçilince önerilen birim */
  unit?: string;
  /** Toplam hesaplandığı için birim değiştirilemez. */
  fixedUnit?: boolean;
  /** Seçilebilecek birimler. Günün toplamı, `primaryUnit` değeri seçilen birim olan alandır. */
  units?: UnitId[];
  /**
   * Alışkanlığın adında geçerse bu tür formda önerilir. Sonu * olanlar kelimenin başıyla,
   * diğerleri kelimenin tamamıyla eşleşir. Bütün dillerin kelimeleri birleşiktir.
   */
  keywords: string[];
  /** Grafiklerde gösterilen oran (of / per); alışkanlığın birimi şablonunkiyle aynıysa hesaplanır. */
  ratio?: { label: string; of: string; per: string; format: (value: number) => string };
  fields: Field[];
};

const getRows = (field: ListField, item: Item) => item[field.rows.key] as Row[];

/** Anahtar kelimeler her dilde boşlukla ayrılmış tek metindir; bütün diller birleştirilir. */
const keywordsOf = (id: TemplateId) =>
  allMessages(`template.${id}.keywords` as MessageKey).flatMap((text) => text.split(/\s+/)).filter(Boolean);

/** 32.1 → "32:06" */
export function formatTime(minutes: number): string {
  const seconds = Math.round(minutes * 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** 5.5 → "5:30 dk/km" */
export function formatPace(minutes: number): string {
  return t('template.run.pace', { value: formatTime(minutes) });
}

/**
 * Metinler getter ile okunur; böylece şablon nesnesi bir kez kurulsa da dil değişince güncel kalır.
 * Alan `key` değerleri kayıtlarda saklandığı için çevrilmez.
 */
export const TEMPLATES: Template[] = [
  {
    id: 'amount',
    get label() {
      return t('template.amount.label');
    },
    get addLabel() {
      return t('template.amount.add');
    },
    get editLabel() {
      return t('template.amount.edit');
    },
    keywords: [],
    fields: [
      {
        kind: 'number',
        key: 'amount',
        get label() {
          return t('template.amount.amount.label');
        },
        primary: true,
      },
    ],
  },
  {
    id: 'strength',
    get label() {
      return t('template.strength.label');
    },
    get addLabel() {
      return t('template.strength.add');
    },
    get editLabel() {
      return t('template.strength.edit');
    },
    unit: 'kg',
    fixedUnit: true,
    get keywords() {
      return keywordsOf('strength');
    },
    fields: [
      {
        kind: 'text',
        key: 'type',
        get label() {
          return t('template.strength.type.label');
        },
        get placeholder() {
          return t('template.strength.type.placeholder');
        },
        get groupLabel() {
          return t('template.strength.type.groupLabel');
        },
        get options() {
          return tl('template.strength.type.options');
        },
      },
      {
        kind: 'number',
        key: 'duration',
        get label() {
          return t('template.strength.duration.label');
        },
        get chartLabel() {
          return t('template.strength.duration.chartLabel');
        },
        get unit() {
          return t('template.strength.duration.unit');
        },
      },
      {
        kind: 'list',
        key: 'exercises',
        get itemLabel() {
          return tp('template.strength.exercises.itemLabel', 1);
        },
        itemCount: (count) => `${count} ${tp('template.strength.exercises.itemLabel', count)}`,
        get options() {
          return tl('template.strength.exercises.options');
        },
        rows: {
          key: 'sets',
          get label() {
            return t('template.strength.exercises.sets.label');
          },
          get countLabel() {
            return t('template.strength.exercises.sets.countLabel');
          },
          max: 20,
          fields: [
            {
              kind: 'number',
              key: 'reps',
              get label() {
                return t('template.strength.exercises.sets.reps.label');
              },
              integer: true,
            },
            {
              kind: 'number',
              key: 'weight',
              get label() {
                return t('template.strength.exercises.sets.weight.label');
              },
              optional: true,
            },
          ],
        },
        get copyLabel() {
          return t('template.strength.exercises.copyLabel');
        },
        get totalLabel() {
          return t('template.strength.exercises.totalLabel');
        },
        get progressLabel() {
          return t('template.strength.exercises.progressLabel');
        },
        rowTotal: ({ reps, weight = 0 }) => reps * weight,
        describeRows: (rows) => {
          const [first] = rows;
          const repsUnit = t('template.strength.repsUnit');
          const same = rows.every(
            ({ reps, weight }) => reps === first.reps && weight === first.weight,
          );
          if (same) {
            const weight = first.weight ? `, ${formatAmount(first.weight)} kg` : '';
            return `${rows.length}×${first.reps}${weight}`;
          }
          if (rows.every(({ weight }) => !weight)) {
            return `${rows.map(({ reps }) => reps).join(', ')} ${repsUnit}`;
          }
          return rows
            .map(({ reps, weight }) =>
              weight ? `${reps}×${formatAmount(weight)} kg` : `${reps} ${repsUnit}`,
            )
            .join(', ');
        },
      },
    ],
  },
  {
    id: 'run',
    get label() {
      return t('template.run.label');
    },
    get addLabel() {
      return t('template.run.add');
    },
    get editLabel() {
      return t('template.run.edit');
    },
    unit: 'km',
    get keywords() {
      return keywordsOf('run');
    },
    ratio: {
      get label() {
        return t('template.run.ratio.label');
      },
      of: 'duration',
      per: 'distance',
      format: formatPace,
    },
    fields: [
      {
        kind: 'number',
        key: 'distance',
        get label() {
          return t('template.run.distance.label');
        },
        primary: true,
      },
      {
        kind: 'number',
        key: 'duration',
        get label() {
          return t('template.run.duration.label');
        },
        get unit() {
          return t('template.run.duration.unit');
        },
        time: true,
      },
      {
        kind: 'text',
        key: 'type',
        get label() {
          return t('template.run.type.label');
        },
        get placeholder() {
          return t('template.run.type.placeholder');
        },
        get groupLabel() {
          return t('template.run.type.groupLabel');
        },
        get options() {
          return tl('template.run.type.options');
        },
      },
    ],
  },
  {
    id: 'walk',
    get label() {
      return t('template.walk.label');
    },
    get addLabel() {
      return t('template.walk.add');
    },
    get editLabel() {
      return t('template.walk.edit');
    },
    unit: 'minute',
    units: ['minute', 'km', 'step'],
    get keywords() {
      return keywordsOf('walk');
    },
    ratio: {
      get label() {
        return t('template.run.ratio.label');
      },
      of: 'duration',
      per: 'distance',
      format: formatPace,
    },
    fields: [
      {
        kind: 'number',
        key: 'duration',
        get label() {
          return t('template.run.duration.label');
        },
        get unit() {
          return t('template.run.duration.unit');
        },
        primaryUnit: 'minute',
      },
      {
        kind: 'number',
        key: 'distance',
        get label() {
          return t('template.run.distance.label');
        },
        unit: 'km',
        primaryUnit: 'km',
      },
      {
        kind: 'number',
        key: 'steps',
        get label() {
          return t('template.walk.steps.label');
        },
        unit: 'step',
        integer: true,
        primaryUnit: 'step',
      },
    ],
  },
  {
    id: 'reading',
    get label() {
      return t('template.reading.label');
    },
    get addLabel() {
      return t('template.reading.add');
    },
    get editLabel() {
      return t('template.reading.edit');
    },
    unit: 'page',
    get keywords() {
      return keywordsOf('reading');
    },
    fields: [
      {
        kind: 'number',
        key: 'pages',
        get label() {
          return t('template.reading.pages.label');
        },
        primary: true,
      },
      {
        kind: 'text',
        key: 'book',
        get label() {
          return t('template.reading.book.label');
        },
        get placeholder() {
          return t('template.reading.book.placeholder');
        },
        get groupLabel() {
          return t('template.reading.book.groupLabel');
        },
      },
    ],
  },
  {
    id: 'water',
    get label() {
      return t('template.water.label');
    },
    get addLabel() {
      return t('template.water.add');
    },
    get editLabel() {
      return t('template.water.edit');
    },
    unit: 'glass',
    // Formda önerilmez; eski kayıtlar ve hazır alışkanlıklar için durur.
    keywords: [],
    fields: [
      {
        kind: 'number',
        key: 'glasses',
        get label() {
          return t('template.water.glasses.label');
        },
        primary: true,
      },
    ],
  },
  {
    id: 'study',
    get label() {
      return t('template.study.label');
    },
    get addLabel() {
      return t('template.study.add');
    },
    get editLabel() {
      return t('template.study.edit');
    },
    unit: 'minute',
    units: ['minute', 'hour'],
    get keywords() {
      return keywordsOf('study');
    },
    fields: [
      {
        kind: 'number',
        key: 'duration',
        get label() {
          return t('template.study.duration.label');
        },
      },
      {
        kind: 'text',
        key: 'subject',
        get label() {
          return t('template.study.subject.label');
        },
        get placeholder() {
          return t('template.study.subject.placeholder');
        },
        get groupLabel() {
          return t('template.study.subject.groupLabel');
        },
      },
      {
        kind: 'text',
        key: 'type',
        get label() {
          return t('template.study.type.label');
        },
        get placeholder() {
          return t('template.study.type.placeholder');
        },
        get groupLabel() {
          return t('template.study.type.groupLabel');
        },
        get options() {
          return tl('template.study.type.options');
        },
      },
      {
        kind: 'rating',
        key: 'focus',
        get label() {
          return t('template.study.focus.label');
        },
      },
    ],
  },
  {
    id: 'sleep',
    get label() {
      return t('template.sleep.label');
    },
    get addLabel() {
      return t('template.sleep.add');
    },
    get editLabel() {
      return t('template.sleep.edit');
    },
    unit: 'hour',
    units: ['hour'],
    get keywords() {
      return keywordsOf('sleep');
    },
    fields: [
      {
        kind: 'clock',
        key: 'bed',
        get label() {
          return t('template.sleep.bed.label');
        },
      },
      {
        kind: 'clock',
        key: 'wake',
        get label() {
          return t('template.sleep.wake.label');
        },
      },
      {
        kind: 'number',
        key: 'hours',
        get label() {
          return t('template.sleep.hours.label');
        },
        between: ['bed', 'wake'],
      },
      {
        kind: 'rating',
        key: 'quality',
        get label() {
          return t('template.sleep.quality.label');
        },
      },
    ],
  },
  {
    id: 'meditation',
    get label() {
      return t('template.meditation.label');
    },
    get addLabel() {
      return t('template.meditation.add');
    },
    get editLabel() {
      return t('template.meditation.edit');
    },
    unit: 'minute',
    units: ['minute', 'hour'],
    get keywords() {
      return keywordsOf('meditation');
    },
    fields: [
      {
        kind: 'number',
        key: 'duration',
        get label() {
          return t('template.meditation.duration.label');
        },
      },
      {
        kind: 'text',
        key: 'type',
        get label() {
          return t('template.meditation.type.label');
        },
        get placeholder() {
          return t('template.meditation.type.placeholder');
        },
        get groupLabel() {
          return t('template.meditation.type.groupLabel');
        },
        get options() {
          return tl('template.meditation.type.options');
        },
      },
      {
        kind: 'rating',
        key: 'before',
        get label() {
          return t('template.meditation.before.label');
        },
        get shortLabel() {
          return t('mood.before');
        },
      },
      {
        kind: 'rating',
        key: 'after',
        get label() {
          return t('template.meditation.after.label');
        },
        get shortLabel() {
          return t('mood.after');
        },
      },
    ],
  },
  {
    id: 'savings',
    get label() {
      return t('template.savings.label');
    },
    get addLabel() {
      return t('template.savings.add');
    },
    get editLabel() {
      return t('template.savings.edit');
    },
    get keywords() {
      return keywordsOf('savings');
    },
    fields: [
      {
        kind: 'number',
        key: 'amount',
        get label() {
          return t('template.savings.amount.label');
        },
        primary: true,
      },
      {
        kind: 'text',
        key: 'source',
        get label() {
          return t('template.savings.source.label');
        },
        get placeholder() {
          return t('template.savings.source.placeholder');
        },
        get groupLabel() {
          return t('template.savings.source.groupLabel');
        },
        get options() {
          return tl('template.savings.source.options');
        },
      },
    ],
  },
];

export function getTemplate(id: TemplateId): Template {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0];
}

/**
 * Adda Türkçe harf varsa anahtar kelimede de olmalı: "şınav" ile "sınav" ayrı kelimelerdir.
 * Tersi serbesttir; "kosu" yazan da "koşu"yu bulur.
 */
function hasSameLetters(word: string, keyword: string): boolean {
  return [...keyword].every((letter, i) => !/[şğüöç]/i.test(word[i] ?? '') || fold(letter) !== letter);
}

/**
 * Formda önerilecek türler. Alışkanlıkla ilgili tür yoksa boş döner.
 * @param selected Kayıtlı tür; ilgisiz görünse de ayar sessizce değişmesin diye listede kalır.
 * Su türü bunun dışındadır: tek alanı miktarla aynıdır, seçtirmenin anlamı yoktur.
 */
export function getRelevantTemplates(name: string, selected: TemplateId): Template[] {
  // fold harf sayısını değiştirmez; kelimelerin yazıldığı hâli aynı yerden alınır.
  const words = [...fold(name).matchAll(/[a-z0-9]+/g)].map(({ 0: text, index }) => ({
    text,
    written: name.slice(index, index + text.length),
  }));
  const matches = ({ id, keywords }: Template) =>
    (id === selected && id !== 'amount' && id !== 'water') ||
    keywords.some((keyword) => {
      const text = fold(keyword);
      const stem = text.replace('*', '');
      return words.some(
        (word) =>
          (text === stem ? word.text === stem : word.text.startsWith(stem)) &&
          hasSameLetters(word.written, keyword.replace('*', '')),
      );
    });
  const relevant = TEMPLATES.filter(matches);
  return relevant.length > 0 ? [TEMPLATES[0], ...relevant] : [];
}

/** İlk detay sürümünde hareketin tek tekrar ve ağırlığı vardı: { sets: 3, reps: 10, weight: 60 } */
type OldExercise = { name: string; sets: number; reps: number; weight?: number };

export function hasOldExercises({ template, values }: Details): boolean {
  const items = values.exercises as unknown as (Item | OldExercise)[] | undefined;
  return template === 'strength' && (items ?? []).some((item) => typeof item.sets === 'number');
}

/** Eski hareketleri o kadar eş sete çevirir. */
export function upgradeDetails(details: Details): Details {
  if (!hasOldExercises(details)) return details;
  const items = details.values.exercises as unknown as (Item | OldExercise)[];
  const exercises = items.map((item): Item => {
    if (typeof item.sets !== 'number') return item as Item;
    const { name, sets, reps, weight } = item as OldExercise;
    const row: Row = weight === undefined ? { reps } : { reps, weight };
    return { name, sets: Array.from({ length: Math.min(sets, 20) }, () => ({ ...row })) };
  });
  return { ...details, values: { ...details.values, exercises } };
}

/** Hazır seçeneğin bütün dillerdeki adından listedeki sırası; anahtar `fold(ad)` */
const optionIndexes = new Map<ListKey, Map<string, number>>();

function getOptionIndexes(key: ListKey): Map<string, number> {
  let indexes = optionIndexes.get(key);
  if (!indexes) {
    const lists = allLanguages((lang) => listIn(lang, key));
    indexes = new Map(lists.flatMap((names) => names.map((name, i) => [fold(name), i] as const)));
    optionIndexes.set(key, indexes);
  }
  return indexes;
}

/**
 * Kayıttaki hazır seçenekleri verilen dildeki adlarıyla gösterir: "Rahat" → "Easy". Kullanıcının
 * kendi yazdıkları değişmez.
 */
export function localizeDetails(details: Details, language: Language): Details {
  let values = details.values;
  for (const field of getTemplate(details.template).fields) {
    const value = values[field.key];
    if ((field.kind !== 'text' && field.kind !== 'list') || !field.options || value === undefined) continue;
    const key = `template.${details.template}.${field.key}.options` as ListKey;
    const translate = (name: string) => {
      const index = getOptionIndexes(key).get(fold(name.trim()));
      return index === undefined ? name : listIn(language, key)[index];
    };
    if (typeof value === 'string') {
      const name = translate(value);
      if (name !== value) values = { ...values, [field.key]: name };
    } else if (Array.isArray(value) && value.some(({ name }) => translate(name) !== name)) {
      values = { ...values, [field.key]: value.map((item) => ({ ...item, name: translate(item.name) })) };
    }
  }
  return values === details.values ? details : { ...details, values };
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Alan günün toplamı mı? Birimi seçilebilen türlerde alışkanlığın birimine bağlıdır. */
export function isPrimary({ units, fields }: Template, field: Field, unit: string): boolean {
  if (field.kind !== 'number') return false;
  if (!units) return !!field.primary;
  const id = unitId(unit);
  const numbers = fields.filter((item) => item.kind === 'number');
  return field === (numbers.find(({ primaryUnit }) => primaryUnit === id) ?? numbers[0]);
}

/** Günün oranı, örn. "Ortalama tempo 5:30 dk/km"; hesaplanamıyorsa null */
export function getDayRatio(template: Template, values: Values, unit: string): string | null {
  const { ratio, units } = template;
  if (!ratio || (!units && unitId(unit) !== unitId(template.unit ?? ''))) return null;
  const [top, bottom] = [Number(values[ratio.of] ?? 0), Number(values[ratio.per] ?? 0)];
  return top > 0 && bottom > 0 ? `${ratio.label} ${ratio.format(top / bottom)}` : null;
}

/** Alanlar, birimi seçilebilen türlerde ana alan başta olacak şekilde */
export function getFields(template: Template, unit: string): Field[] {
  if (!template.units || template.units.length === 1) return template.fields;
  const main = template.fields.filter((field) => isPrimary(template, field, unit));
  return [...main, ...template.fields.filter((field) => !main.includes(field))];
}

/** Sayı alanının yazımı: süre "32:06", tam dakikaysa "32" */
function formatNumber(field: NumberField, value: number): string {
  return field.time && Math.round(value * 60) % 60 !== 0 ? formatTime(value) : formatAmount(value);
}

/** "7:30" → "07:30", "23" → "23:00"; boşsa undefined, hatalıysa null */
export function parseClock(text: string): string | null | undefined {
  if (text.trim() === '' || text.trim() === ':') return undefined;
  const match = /^(\d{1,2})(?::(\d{0,2}))?$/.exec(text.trim());
  if (!match || Number(match[1]) > 23 || Number(match[2] || 0) > 59) return null;
  return `${match[1].padStart(2, '0')}:${(match[2] || '0').padStart(2, '0')}`;
}

/** "23:30" → 1410 */
export function clockMinutes(clock: string): number {
  const [hour, minute] = clock.split(':').map(Number);
  return hour * 60 + minute;
}

/** İki saatin arası, saat cinsinden; gece yarısını aşabilir. Biri yoksa ya da ikisi aynıysa null */
function getBetween(field: Field, values: Record<string, unknown>): number | null {
  if (field.kind !== 'number' || !field.between) return null;
  const [start, end] = field.between.map((key) => {
    const value = values[key];
    return typeof value === 'string' ? parseClock(value) : undefined;
  });
  if (!start || !end || start === end) return null;
  return round(((clockMinutes(end) - clockMinutes(start) + 1440) % 1440) / 60);
}

/** Değer başka alanlardan mı hesaplanıyor? Öyleyse elle yazılmaz ve karttan değiştirilmez. */
export function isCalculated(field: Field, values: Record<string, unknown>): boolean {
  return getBetween(field, values) !== null;
}

/** Günün `done` içine yazılacak toplamı */
export function getTotal(template: Template, values: Values, unit: string): number {
  return round(
    template.fields.reduce((sum, field) => {
      const value = values[field.key];
      if (field.kind === 'list' && Array.isArray(value)) {
        return value
          .flatMap((item) => getRows(field, item))
          .reduce((rowSum, row) => rowSum + field.rowTotal(row), sum);
      }
      return isPrimary(template, field, unit) ? sum + Number(value ?? 0) : sum;
    }, 0),
  );
}

/** Tek satırlık özet: "3 hareket · 4.250 kilo", "5 km · 30 dk" */
export function summarize(details: Details, habitUnit: string): string {
  const template = getTemplate(details.template);
  const unit = (template.fixedUnit ? template.unit : habitUnit) ?? '';
  const parts = getFields(template, habitUnit).flatMap((field) => {
    const value = details.values[field.key];
    if (value === undefined) return [];
    if (field.kind === 'clock') {
      // İki saat de girildiyse süreyle birlikte yazılır.
      const paired = template.fields.some(
        (item) => item.kind === 'number' && item.between?.includes(field.key) && isCalculated(item, details.values),
      );
      return paired ? [] : [`${field.label} ${value}`];
    }
    if (field.kind === 'number' && field.between) {
      const times = isCalculated(field, details.values)
        ? [field.between.map((key) => details.values[key]).join(' – ')]
        : [];
      return [...times, formatDuration(Number(value) * 60)];
    }
    if (field.kind === 'number') return [`${formatNumber(field, Number(value))} ${unitLabel(field.unit ?? unit, Number(value))}`];
    if (field.kind === 'text') return [String(value)];
    if (field.kind === 'rating') {
      return [t('rating.short', { label: field.shortLabel ?? field.label, value: Number(value) })];
    }
    const total = getTotal(template, details.values, unit);
    const count = field.itemCount((value as Item[]).length);
    return total > 0 ? [count, `${formatAmount(total)} ${unitLabel(unit, total)}`] : [count];
  });
  return parts.join(' · ');
}

/** Liste öğeleri satır satır: "Bench Press: 3×10, 60 kg" */
export function describeItems(details: Details): string[] {
  return getTemplate(details.template).fields.flatMap((field) =>
    field.kind === 'list'
      ? ((details.values[field.key] as Item[] | undefined) ?? []).map(
          (item) => `${item.name}: ${field.describeRows(getRows(field, item))}`,
        )
      : [],
  );
}

// --- Detay ekranındaki taslak: sayılar yazılırken metin olarak tutulur. ---

export type DraftItem = {
  id: string;
  name: string;
  count: string;
  /** Sayı azaltılınca fazla satırlar burada durur; yeniden artırılırsa yazılanlar geri gelir. */
  rows: Record<string, string>[];
};
export type Draft = Record<string, string | DraftItem[]>;

let nextId = 0;

/** @param item Verilmezse yalnızca adı olan boş öğe */
export function toDraftItem(field: ListField, item: Item | { name: string }): DraftItem {
  nextId += 1;
  const rows = ((item as Item)[field.rows.key] as Row[] | undefined) ?? [];
  return {
    id: String(nextId),
    name: item.name,
    count: rows.length > 0 ? String(rows.length) : '',
    rows: rows.map((row) =>
      Object.fromEntries(Object.entries(row).map(([key, value]) => [key, formatAmount(value)])),
    ),
  };
}

/** Geçerli satır sayısı; boşsa ya da sınır dışındaysa null. */
export function parseCount(field: ListField, text: string): number | null {
  const count = /^\d+$/.test(text) ? Number(text) : 0;
  return count >= 1 && count <= field.rows.max ? count : null;
}

export function getVisibleRows(field: ListField, item: DraftItem): Record<string, string>[] {
  return item.rows.slice(0, parseCount(field, item.count) ?? 0);
}

export function setCount(field: ListField, item: DraftItem, text: string): DraftItem {
  const missing = (parseCount(field, text) ?? 0) - item.rows.length;
  const added = Array.from({ length: Math.max(0, missing) }, () => ({}));
  return { ...item, count: text, rows: [...item.rows, ...added] };
}

export function setRowText(item: DraftItem, index: number, key: string, text: string): DraftItem {
  const rows = item.rows.map((row, i) => (i === index ? { ...row, [key]: text } : row));
  return { ...item, rows };
}

/** İlk satırın değerlerini bütün satırlara yazar. */
export function fillRows(item: DraftItem): DraftItem {
  return { ...item, rows: item.rows.map(() => ({ ...item.rows[0] })) };
}

/** @param amount Detayı olmayan günün miktarı; ana sayı alanına dolar. */
export function toDraft(
  template: Template,
  values: Values | undefined,
  amount: number,
  unit: string,
): Draft {
  return Object.fromEntries(
    template.fields.map((field) => {
      const value = values?.[field.key];
      if (field.kind === 'list')
        return [field.key, ((value as Item[]) ?? []).map((item) => toDraftItem(field, item))];
      if (field.kind === 'number' && typeof value === 'number')
        return [field.key, formatNumber(field, value)];
      if (field.kind === 'rating') return [field.key, value ? String(value) : ''];
      if (typeof value === 'string') return [field.key, value];
      const legacy = !values && isPrimary(template, field, unit) && amount > 0;
      return [field.key, legacy ? formatAmount(amount) : ''];
    }),
  );
}

/** "32:06" → 32.1; saniyesiz yazılan dakika ondalıklı da olabilir: "32,5" */
export function parseTime(text: string): number | null {
  if (!text.includes(':')) return parseAmount(text);
  const match = /^(\d*):(\d{1,2})$/.exec(text.trim());
  if (!match || Number(match[2]) > 59) return null;
  const minutes = Number(match[1]) + Number(match[2]) / 60;
  return minutes > 0 ? Math.round(minutes * 10_000) / 10_000 : null;
}

/** Alan boş bırakılabiliyorsa undefined, hatalıysa null döner. */
function parseNumber(field: NumberField, text: string, required: boolean) {
  if (text.trim() === '' || (!required && Number(text.replace(',', '.')) === 0)) {
    return required ? null : undefined;
  }
  const value = field.time ? parseTime(text) : parseAmount(text);
  return value === null || (field.integer && !Number.isInteger(value)) ? null : value;
}

export function isNumberValid(field: NumberField, text: string, required: boolean): boolean {
  return parseNumber(field, text, required) !== null;
}

/** Taslağı kaydedilecek değerlere çevirir; hatalı alan varsa null döner. */
export function parseDraft({ fields }: Template, draft: Draft): Values | null {
  const values: Values = {};
  for (const field of fields) {
    const value = draft[field.key];
    if (field.kind === 'list') {
      const items: Item[] = [];
      for (const draftItem of value as DraftItem[]) {
        if (parseCount(field, draftItem.count) === null) return null;
        const rows: Row[] = [];
        for (const texts of getVisibleRows(field, draftItem)) {
          const row: Row = {};
          for (const cell of field.rows.fields) {
            const parsed = parseNumber(cell, texts[cell.key] ?? '', !cell.optional);
            if (parsed === null) return null;
            if (parsed !== undefined) row[cell.key] = parsed;
          }
          rows.push(row);
        }
        items.push({ name: draftItem.name, [field.rows.key]: rows });
      }
      if (items.length > 0) values[field.key] = items;
    } else if (isCalculated(field, draft)) {
      values[field.key] = getBetween(field, draft)!;
    } else if (field.kind === 'clock') {
      const clock = parseClock(value as string);
      if (clock === null) return null;
      if (clock) values[field.key] = clock;
    } else if (field.kind === 'number') {
      const parsed = parseNumber(field, value as string, false);
      if (parsed === null) return null;
      if (parsed !== undefined) values[field.key] = parsed;
    } else if (field.kind === 'rating') {
      if (value) values[field.key] = Number(value);
    } else if ((value as string).trim() !== '') {
      values[field.key] = (value as string).trim();
    }
  }
  return values;
}

// --- Önceki kayıtlardan öneriler ---

type DetailsByDay = Record<string, Details> | undefined;

/** Aynı şablonla girilmiş diğer günler, yeniden eskiye */
function otherDays(all: DetailsByDay, template: Template, day: string): [string, Details][] {
  return Object.entries(all ?? {})
    .filter(([key, details]) => key !== day && details.template === template.id)
    .sort(([a], [b]) => (a < b ? 1 : -1));
}

/** Bu günden önce listeye öğe girilmiş son gün */
export function getLastList(
  all: DetailsByDay,
  template: Template,
  field: ListField,
  day: string,
): { day: string; items: Item[] } | null {
  for (const [key, { values }] of otherDays(all, template, day)) {
    const items = values[field.key] as Item[] | undefined;
    if (key < day && items?.length) return { day: key, items };
  }
  return null;
}

export type CopyDay = { day: string; type?: string; items: Item[] };

/** Listesi kopyalanabilecek diğer günler, yeniden eskiye */
export function getCopyDays(
  all: DetailsByDay,
  template: Template,
  field: ListField,
  day: string,
): CopyDay[] {
  return otherDays(all, template, day).flatMap(([key, { values }]) => {
    const items = values[field.key] as Item[] | undefined;
    if (!items?.length) return [];
    return [{ day: key, type: typeof values.type === 'string' ? values.type : undefined, items }];
  });
}

/** Daha önce girilmiş öğeler, adına göre tekil; değerler en son girilendir. */
export function getUsedItems(
  all: DetailsByDay,
  template: Template,
  field: ListField,
  day: string,
): Map<string, Item> {
  const used = new Map<string, Item>();
  for (const [, { values }] of otherDays(all, template, day)) {
    for (const item of (values[field.key] as Item[] | undefined) ?? []) {
      if (!used.has(item.name)) used.set(item.name, item);
    }
  }
  return used;
}

/** Metin alanına son yazılanlar, örn. son okunan kitaplar */
export function getRecentTexts(
  all: DetailsByDay,
  template: Template,
  key: string,
  day: string,
  limit = 3,
): string[] {
  const texts = otherDays(all, template, day).flatMap(([, { values }]) =>
    typeof values[key] === 'string' ? [values[key]] : [],
  );
  return [...new Set(texts)].slice(0, limit);
}
