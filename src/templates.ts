import { formatAmount, parseAmount } from './amount';

/**
 * Alışkanlık türüne göre gün sonunda girilebilen detaylar.
 * Yeni tür eklemek için TEMPLATES'e bir kayıt eklemek yeterli; detay ekranı, kart özeti ve
 * geçmiş sayfası alanları buradan okur.
 */
export type TemplateId = 'amount' | 'strength' | 'run' | 'reading' | 'water';

type NumberField = {
  kind: 'number';
  key: string;
  label: string;
  /** Boşsa alışkanlığın kendi birimi kullanılır. */
  unit?: string;
  integer?: boolean;
  /** Yalnızca liste öğelerinde anlamlı: boş bırakılabilir. Öğe dışındaki alanlar hep isteğe bağlı. */
  optional?: boolean;
  /** Günün toplamı bu alandır; detaysız eski miktarlar da buraya dolar. */
  primary?: boolean;
};

type TextField = { kind: 'text'; key: string; label: string; placeholder?: string };

export type ListField = {
  kind: 'list';
  key: string;
  /** Küçük harfle, örn. "hareket" */
  itemLabel: string;
  /** Öğenin adı; hazır seçeneklerden seçilir ya da yazılır. */
  nameKey: string;
  options: string[];
  fields: NumberField[];
  copyLabel: string;
  itemTotal: (item: Item) => number;
  describeItem: (item: Item) => string;
};

export type Field = NumberField | TextField | ListField;

export type Item = Record<string, number | string>;
export type Values = Record<string, number | string | Item[]>;
export type Details = { template: TemplateId; values: Values };

export type Template = {
  id: TemplateId;
  /** Formdaki "Detay türü" seçeneği */
  label: string;
  /** Karttaki düğme: "Detay ekle" / "Miktar ekle" */
  noun: string;
  /** Seçilince önerilen birim */
  unit?: string;
  /** Toplam hesaplandığı için birim değiştirilemez. */
  fixedUnit?: boolean;
  fields: Field[];
};

const number = (item: Item, key: string) => Number(item[key] ?? 0);

export const TEMPLATES: Template[] = [
  {
    id: 'amount',
    label: 'Yalnızca miktar',
    noun: 'Miktar',
    fields: [{ kind: 'number', key: 'amount', label: 'Miktar', primary: true }],
  },
  {
    id: 'strength',
    label: 'Ağırlık antrenmanı',
    noun: 'Detay',
    unit: 'kilo',
    fixedUnit: true,
    fields: [
      {
        kind: 'list',
        key: 'exercises',
        itemLabel: 'hareket',
        nameKey: 'name',
        options: [
          'Bench Press',
          'Squat',
          'Deadlift',
          'Overhead Press',
          'Barbell Row',
          'Pull-up',
          'Lat Pulldown',
          'Biceps Curl',
          'Incline Bench Press',
          'Dumbbell Press',
          'Dumbbell Row',
          'Romanian Deadlift',
          'Front Squat',
          'Leg Press',
          'Lunge',
          'Leg Curl',
          'Leg Extension',
          'Hip Thrust',
          'Calf Raise',
          'Lateral Raise',
          'Face Pull',
          'Seated Cable Row',
          'Triceps Pushdown',
          'Hammer Curl',
          'Dips',
          'Chin-up',
        ],
        fields: [
          { kind: 'number', key: 'sets', label: 'Set', integer: true },
          { kind: 'number', key: 'reps', label: 'Tekrar', integer: true },
          { kind: 'number', key: 'weight', label: 'Ağırlık (kg)', optional: true },
        ],
        copyLabel: 'Son antrenmanı kopyala',
        itemTotal: (item) => number(item, 'sets') * number(item, 'reps') * number(item, 'weight'),
        describeItem: (item) =>
          `${item.name}: ${item.sets}×${item.reps}` +
          (item.weight ? `, ${formatAmount(number(item, 'weight'))} kg` : ''),
      },
    ],
  },
  {
    id: 'run',
    label: 'Koşu',
    noun: 'Detay',
    unit: 'km',
    fields: [
      { kind: 'number', key: 'distance', label: 'Mesafe', primary: true },
      { kind: 'number', key: 'duration', label: 'Süre', unit: 'dk' },
    ],
  },
  {
    id: 'reading',
    label: 'Kitap okuma',
    noun: 'Detay',
    unit: 'sayfa',
    fields: [
      { kind: 'number', key: 'pages', label: 'Okunan', primary: true },
      { kind: 'text', key: 'book', label: 'Kitap adı', placeholder: 'Örn. Kürk Mantolu Madonna' },
    ],
  },
  {
    id: 'water',
    label: 'Su içme',
    noun: 'Miktar',
    unit: 'bardak',
    fields: [{ kind: 'number', key: 'glasses', label: 'İçilen su', primary: true }],
  },
];

export function getTemplate(id: TemplateId): Template {
  return TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0];
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Günün `done` içine yazılacak toplamı */
export function getTotal({ fields }: Template, values: Values): number {
  return round(
    fields.reduce((sum, field) => {
      const value = values[field.key];
      if (field.kind === 'list' && Array.isArray(value)) {
        return value.reduce((itemSum, item) => itemSum + field.itemTotal(item), sum);
      }
      return field.kind === 'number' && field.primary ? sum + Number(value ?? 0) : sum;
    }, 0),
  );
}

/** Tek satırlık özet: "3 hareket · 4.250 kilo", "5 km · 30 dk" */
export function summarize(details: Details, habitUnit: string): string {
  const template = getTemplate(details.template);
  const unit = template.fixedUnit ? template.unit : habitUnit;
  const parts = template.fields.flatMap((field) => {
    const value = details.values[field.key];
    if (value === undefined) return [];
    if (field.kind === 'number') return [`${formatAmount(Number(value))} ${field.unit ?? unit}`];
    if (field.kind === 'text') return [String(value)];
    const total = getTotal(template, details.values);
    const count = `${(value as Item[]).length} ${field.itemLabel}`;
    return total > 0 ? [count, `${formatAmount(total)} ${unit}`] : [count];
  });
  return parts.join(' · ');
}

/** Liste öğeleri satır satır: "Bench Press: 3×10, 60 kg" */
export function describeItems(details: Details): string[] {
  return getTemplate(details.template).fields.flatMap((field) =>
    field.kind === 'list'
      ? ((details.values[field.key] as Item[] | undefined) ?? []).map(field.describeItem)
      : [],
  );
}

// --- Detay ekranındaki taslak: sayılar yazılırken metin olarak tutulur. ---

export type DraftItem = { id: string; texts: Record<string, string> };
export type Draft = Record<string, string | DraftItem[]>;

let nextId = 0;

export function toDraftItem(item: Item): DraftItem {
  nextId += 1;
  const texts = Object.fromEntries(
    Object.entries(item).map(([key, value]) => [
      key,
      typeof value === 'number' ? formatAmount(value) : value,
    ]),
  );
  return { id: String(nextId), texts };
}

/** @param amount Detayı olmayan günün miktarı; ana sayı alanına dolar. */
export function toDraft({ fields }: Template, values: Values | undefined, amount: number): Draft {
  return Object.fromEntries(
    fields.map((field) => {
      const value = values?.[field.key];
      if (field.kind === 'list') return [field.key, ((value as Item[]) ?? []).map(toDraftItem)];
      if (typeof value === 'number') return [field.key, formatAmount(value)];
      if (typeof value === 'string') return [field.key, value];
      const legacy = !values && field.kind === 'number' && field.primary && amount > 0;
      return [field.key, legacy ? formatAmount(amount) : ''];
    }),
  );
}

/** Alan boş bırakılabiliyorsa undefined, hatalıysa null döner. */
function parseNumber(field: NumberField, text: string, required: boolean) {
  if (text.trim() === '' || (!required && Number(text.replace(',', '.')) === 0)) {
    return required ? null : undefined;
  }
  const value = parseAmount(text);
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
      for (const { texts } of value as DraftItem[]) {
        const item: Item = { [field.nameKey]: texts[field.nameKey] };
        for (const sub of field.fields) {
          const parsed = parseNumber(sub, texts[sub.key] ?? '', !sub.optional);
          if (parsed === null) return null;
          if (parsed !== undefined) item[sub.key] = parsed;
        }
        items.push(item);
      }
      if (items.length > 0) values[field.key] = items;
    } else if (field.kind === 'number') {
      const parsed = parseNumber(field, value as string, false);
      if (parsed === null) return null;
      if (parsed !== undefined) values[field.key] = parsed;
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
      const name = String(item[field.nameKey]);
      if (!used.has(name)) used.set(name, item);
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
): string[] {
  const texts = otherDays(all, template, day).flatMap(([, { values }]) =>
    typeof values[key] === 'string' ? [values[key]] : [],
  );
  return [...new Set(texts)].slice(0, 3);
}
