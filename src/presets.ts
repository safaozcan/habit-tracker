import { allMessages, t, type MessageKey } from './i18n';
import { OLD_PRESET_NAMES, REMOVED_SKIP_AMOUNT_NAMES } from './i18n/legacy';
import tr from './i18n/locales/tr.json';
import type { HabitDraft } from './storage';
import type { TemplateId } from './templates';
import { HABIT_COLORS } from './theme';
import { fold, isTimesUnit, unitId, type UnitId } from './units';

/** Alışkanlık seçme ekranındaki gruplar, gösterim sırasıyla. Adları `presetCategory.<id>` anahtarlarında. */
export const PRESET_CATEGORIES = [
  { id: 'sport', emoji: '🏃' },
  { id: 'food', emoji: '🥗' },
  { id: 'health', emoji: '🩺' },
  { id: 'sleep', emoji: '😴' },
  { id: 'mind', emoji: '🧘' },
  { id: 'learn', emoji: '📚' },
  { id: 'order', emoji: '✅' },
  { id: 'social', emoji: '❤️' },
  { id: 'quit', emoji: '🚫' },
] as const;

export type PresetCategory = (typeof PRESET_CATEGORIES)[number]['id'];

/** Kategori adı etkin dilde */
export function categoryLabel(id: PresetCategory): string {
  return t(`presetCategory.${id}` as MessageKey);
}

/**
 * Coach.me uygulamasında en çok takip edilen alışkanlıklar, popülerlik sırasıyla.
 * Kaynak: Tony Stubblebine, "The 101 Best Habits to Track"
 * https://readmedium.com/top-100-habits-to-track-in-2018-4940bf459d5
 * Aynı anlama gelen ya da yalnızca süre/saat farkı olan maddeler çıkarıldı.
 *
 * `id` kayıtlarda saklandığı için bir kez yayımlandıktan sonra asla değişmez.
 * Ad ve anahtar kelimeler `preset.<id>.name` ve `preset.<id>.keywords` anahtarlarındadır.
 */
export type HabitPreset = Pick<
  HabitDraft,
  'emoji' | 'color' | 'skipAmount' | 'template' | 'dailyTarget'
> & {
  id: string;
  category: PresetCategory;
  /** 'currency': para birimi dile göre değil kullanıcının parasına göre değişir; birim kimliği değildir. */
  unit: UnitId | 'currency';
};

// Dinamik anahtarların tek geçtiği yer: her hazır kimlik için iki dilde de kaydı testler denetler.
const nameKey = (id: string) => `preset.${id}.name` as MessageKey;
const keywordsKey = (id: string) => `preset.${id}.keywords` as MessageKey;

const [purple, blue, teal, green, orange, red, pink, gray] = HABIT_COLORS.map((item) => item.hex);

const isCountedInTimes = (unit: HabitPreset['unit']) => unit !== 'currency' && isTimesUnit(unit);

const preset = (
  id: string,
  category: PresetCategory,
  emoji: string,
  unit: UnitId | 'currency',
  color: string,
  template: TemplateId = 'amount',
): HabitPreset => ({
  id,
  category,
  emoji,
  unit,
  color,
  // "kez" ile sayılanlar yapıldı/yapılmadı türündedir; miktar sormaya gerek yok.
  skipAmount: isCountedInTimes(unit),
  template,
});

/** Birimi olduğu hâlde tek dokunuşla işaretlenen; "Miktar gir" açılırsa birim hazır gelir. */
const oneTap = (item: HabitPreset): HabitPreset => ({ ...item, skipAmount: true });

export const HABIT_PRESETS: HabitPreset[] = [
  preset('meditate', 'mind', '🧘', 'minute', purple, 'meditation'),
  preset('exercise', 'sport', '🏋️', 'minute', orange),
  preset('no-alcohol', 'quit', '🍷', 'times', red),
  preset('wake-up-early', 'sleep', '🌅', 'times', orange),
  preset('read-book', 'learn', '📚', 'page', blue, 'reading'),
  preset('write-journal', 'mind', '📔', 'page', purple),
  preset('practice-gratitude', 'mind', '🙏', 'times', pink),
  preset('floss', 'health', '🦷', 'times', teal),
  { ...preset('drink-more-water', 'food', '💧', 'glass', blue, 'water'), dailyTarget: 8 },
  preset('daily-priorities', 'order', '🎯', 'piece', red),
  preset('go-to-gym', 'sport', '💪', 'minute', orange),
  preset('three-good-things', 'mind', '😊', 'piece', pink),
  oneTap(preset('take-vitamins', 'health', '💊', 'piece', green)),
  preset('pray', 'mind', '🤲', 'minute', purple),
  preset('brush-teeth-morning', 'health', '🪥', 'times', teal),
  preset('study', 'learn', '📝', 'minute', blue, 'study'),
  preset('make-bed', 'order', '🛏️', 'times', gray),
  preset('no-sweets', 'quit', '🍬', 'times', red),
  preset('stretch', 'sport', '🤸', 'minute', teal),
  preset('eat-breakfast', 'food', '🍳', 'times', orange),
  preset('brush-teeth-evening', 'health', '🪥', 'times', teal),
  preset('no-smoking', 'quit', '🚭', 'times', red),
  preset('cold-shower', 'health', '🚿', 'minute', blue),
  preset('weigh-in', 'health', '⚖️', 'kg', gray),
  preset('run', 'sport', '🏃', 'km', orange, 'run'),
  preset('walk', 'sport', '🚶', 'minute', green, 'walk'),
  preset('push-ups', 'sport', '💪', 'piece', orange),
  preset('no-soda', 'quit', '🥤', 'times', red),
  preset('yoga', 'sport', '🧘', 'minute', teal),
  preset('practice-speaking', 'learn', '🗣️', 'minute', blue, 'study'),
  preset('clean-15-minutes', 'order', '🧹', 'minute', gray),
  preset('affirmations', 'mind', '✨', 'piece', pink),
  preset('sleep-before-midnight', 'sleep', '🌙', 'times', purple),
  preset('inbox-zero', 'order', '📥', 'times', gray),
  preset('slow-carb-diet', 'food', '🫘', 'times', green),
  preset('keep-in-touch', 'social', '👋', 'times', pink),
  oneTap(preset('take-medication', 'health', '💊', 'piece', red)),
  preset('save-money', 'order', '💰', 'currency', green, 'savings'),
  preset('no-fast-food', 'quit', '🍔', 'times', red),
  preset('write-to-do-list', 'order', '✅', 'times', blue),
  preset('write', 'learn', '✍️', 'minute', purple),
  preset('walk-10000-steps', 'sport', '👟', 'step', green, 'walk'),
  preset('no-screens-late', 'sleep', '📵', 'times', gray),
  preset('play-instrument', 'learn', '🎸', 'minute', purple, 'study'),
  preset('no-nail-biting', 'quit', '💅', 'times', red),
  preset('good-posture', 'health', '🧍', 'times', teal),
  preset('read-scripture', 'mind', '📜', 'page', purple),
  preset('quality-time-kids', 'social', '👨‍👩‍👧', 'minute', pink),
  preset('log-food', 'food', '🍽️', 'times', green),
  preset('nofap', 'quit', '🛡️', 'times', gray),
  preset('learn-something-new', 'learn', '💡', 'piece', blue),
  preset('savor-life', 'mind', '🌸', 'minute', pink),
  preset('call-parents', 'social', '📞', 'times', pink),
  preset('no-coffee', 'quit', '☕', 'times', red),
  oneTap(preset('water-first-thing', 'food', '🚰', 'glass', blue, 'water')),
  preset('intermittent-fasting', 'food', '⏳', 'hour', green),
  preset('eat-fruits-vegetables', 'food', '🥦', 'piece', green),
  preset('no-sugar', 'quit', '🍭', 'times', red),
  preset('tell-partner-love', 'social', '❤️', 'times', pink),
  preset('get-up-first-alarm', 'sleep', '🔔', 'times', orange),
  preset('sleep-8-hours', 'sleep', '😴', 'hour', purple, 'sleep'),
  preset('declutter', 'order', '📦', 'piece', gray),
  preset('watch-ted-talk', 'learn', '🎤', 'piece', red),
  preset('eat-vegetarian', 'food', '🥕', 'times', green),
  preset('duolingo', 'learn', '🦉', 'minute', green, 'study'),
  preset('listen-more', 'social', '👂', 'times', teal),
  preset('lift-weights', 'sport', '🏋️', 'kg', orange, 'strength'),
  preset('cook-dinner', 'food', '🍲', 'times', orange),
  preset('count-calories', 'food', '🔢', 'calorie', green),
  preset('no-email-before-breakfast', 'order', '📧', 'times', gray),
  preset('random-act-of-kindness', 'social', '🎁', 'piece', pink),
  preset('draw', 'learn', '🎨', 'minute', purple),
  preset('time-outdoors', 'sport', '🌿', 'minute', green),
  preset('pack-lunch', 'food', '🍱', 'times', orange),
  preset('talk-to-stranger', 'social', '💬', 'piece', teal),
  preset('gratitude-journal', 'mind', '📔', 'times', pink),
  preset('no-porn', 'quit', '🔒', 'times', gray),
  preset('listen-podcast', 'learn', '🎧', 'minute', purple),
  preset('crunches', 'sport', '🔥', 'piece', orange),
  preset('no-facebook', 'quit', '📱', 'times', gray),
];

/**
 * Hazır alışkanlıktan oluşturulurken kaydedilecek birim. Para birimi, o anki dildeki düz metin
 * olarak saklanır (kimlik değil); sonradan dil değişse de kayıtlı miktarların anlamı değişmez.
 */
export function presetUnit(item: HabitPreset): string {
  return item.unit === 'currency' ? t('preset.currency') : item.unit;
}

/** Hazır alışkanlığın etkin dildeki adı; kimlik bilinmiyorsa null */
export function presetName(id: string): string | null {
  return HABIT_PRESETS.some((item) => item.id === id) ? t(nameKey(id)) : null;
}

/** Hazır alışkanlığın bütün dillerdeki adları; bilinmeyen kimlikte boş. */
export function presetNames(id: string): string[] {
  return HABIT_PRESETS.some((item) => item.id === id) ? allMessages(nameKey(id)) : [];
}

/**
 * Adı (yazım farkı gözetmeden, herhangi bir dilde) bir hazır alışkanlığınkiyle aynıysa onun kimliği.
 * Türkçe adı sonradan kısaltılanlar yalnızca eski adıyla tanınır; yoksa kullanıcının kendi yazdığı
 * "Su iç" ya da "Gym" gibi kısa adlar hazır alışkanlık sanılırdı.
 */
export function findPresetId(name: string): string | undefined {
  return HABIT_PRESETS.find((item) => {
    const oldName = OLD_PRESET_NAMES[item.id];
    return (oldName ? [oldName] : presetNames(item.id)).some((other) => isSameName(other, name));
  })?.id;
}

/** Eski kayıtlar hep Türkçedir; adı sonradan kısaltılanlar eski adıyla, diğerleri tr.json'daki adıyla eşleşir. */
const legacyName = (item: HabitPreset) =>
  OLD_PRESET_NAMES[item.id] ?? ((tr as Record<string, unknown>)[nameKey(item.id)] as string);

/** Bu isim, hazır listede "kez" ile sayılan bir alışkanlık mı? Tek dokunuşa sonradan dönenler sayılmaz. */
export function isSkipAmountPreset(name: string): boolean {
  return (
    REMOVED_SKIP_AMOUNT_NAMES.includes(name) ||
    HABIT_PRESETS.some((item) => isCountedInTimes(item.unit) && legacyName(item) === name)
  );
}

/** Şablonlar gelmeden önce eklenmiş alışkanlığın detay türü */
export function getPresetTemplate(name: string, unit: string): TemplateId {
  const id = unitId(unit);
  const match = HABIT_PRESETS.find((item) => legacyName(item) === name && item.unit === id);
  return match?.template ?? 'amount';
}

export { fold };

/** İsmin karşılaştırma için yalın hâli: " Günlük  YAZ. " → "gunlukyaz" */
function simplifyName(name: string): string {
  return (
    fold(name.normalize('NFC'))
      // Kalan şapka ve benzeri işaretler: "û" → "u"
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      // Boşluklar ve klavyeden ya da yapıştırmayla gelebilen görünmez karakterler
      .replace(/[\s\u200b-\u200f\u2060\ufe0f\ufeff]/g, '')
      // Yalnızca baştaki ve sondaki noktalama; "1.5 km" ile "15 km" farklı kalır.
      .replace(/^[.,;:!?'"’“”()-]+|[.,;:!?'"’“”()-]+$/g, '')
  );
}

/** Yazım farklarına (harf büyüklüğü, Türkçe harf, boşluk, noktalama) bakmadan aynı isim mi? */
export function isSameName(a: string, b: string): boolean {
  return simplifyName(a) === simplifyName(b);
}

/** Yazılan bütün kelimeleri içeren hazır alışkanlıklar; isimde geçenler önce gelir. */
export function searchPresets(query: string): HabitPreset[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return HABIT_PRESETS;
  const inName = (item: HabitPreset) =>
    words.every((word) => fold(t(nameKey(item.id))).includes(word));
  const inAll = (item: HabitPreset) =>
    words.every((word) => fold(`${t(nameKey(item.id))} ${t(keywordsKey(item.id))}`).includes(word));
  return [
    ...HABIT_PRESETS.filter(inName),
    ...HABIT_PRESETS.filter((item) => !inName(item) && inAll(item)),
  ];
}
