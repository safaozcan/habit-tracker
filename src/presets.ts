import type { HabitDraft } from './storage';
import type { TemplateId } from './templates';
import { HABIT_COLORS } from './theme';
import { isTimesUnit } from './units';

/** Alışkanlık seçme ekranındaki gruplar, gösterim sırasıyla */
export const PRESET_CATEGORIES = [
  { id: 'sport', label: 'Spor ve hareket', emoji: '🏃' },
  { id: 'food', label: 'Beslenme', emoji: '🥗' },
  { id: 'health', label: 'Sağlık ve bakım', emoji: '🩺' },
  { id: 'sleep', label: 'Uyku', emoji: '😴' },
  { id: 'mind', label: 'Zihin ve maneviyat', emoji: '🧘' },
  { id: 'learn', label: 'Öğrenme ve hobi', emoji: '📚' },
  { id: 'order', label: 'Düzen ve üretkenlik', emoji: '✅' },
  { id: 'social', label: 'İlişkiler', emoji: '❤️' },
  { id: 'quit', label: 'Bırakma', emoji: '🚫' },
] as const;

export type PresetCategory = (typeof PRESET_CATEGORIES)[number]['id'];

/**
 * Coach.me uygulamasında en çok takip edilen alışkanlıklar, popülerlik sırasıyla.
 * Kaynak: Tony Stubblebine, "The 101 Best Habits to Track"
 * https://readmedium.com/top-100-habits-to-track-in-2018-4940bf459d5
 * Aynı anlama gelen ya da yalnızca süre/saat farkı olan maddeler çıkarıldı.
 */
export type HabitPreset = Omit<
  HabitDraft,
  'weeklyTarget' | 'weekdays' | 'dailyTarget' | 'quickAdd' | 'reminder'
> & {
  category: PresetCategory;
  /** Aramada isimle birlikte bakılan eş anlamlılar */
  keywords: string;
};

const [purple, blue, teal, green, orange, red, pink, gray] = HABIT_COLORS.map((item) => item.hex);

const preset = (
  category: PresetCategory,
  emoji: string,
  name: string,
  unit: string,
  color: string,
  keywords = '',
  template: TemplateId = 'amount',
): HabitPreset => ({
  category,
  emoji,
  name,
  unit,
  color,
  // "kez" ile sayılanlar yapıldı/yapılmadı türündedir; miktar sormaya gerek yok.
  skipAmount: isTimesUnit(unit),
  template,
  keywords,
});

export const HABIT_PRESETS: HabitPreset[] = [
  preset('mind', '🧘', 'Meditasyon yap', 'dakika', purple, 'farkındalık nefes'),
  preset('sport', '🏋️', 'Egzersiz yap', 'dakika', orange, 'spor hareket antrenman'),
  preset('quit', '🍷', 'Alkol içme', 'kez', red, 'içki bırak'),
  preset('sleep', '🌅', 'Erken kalk', 'kez', orange, 'uyan sabah'),
  preset('learn', '📚', 'Kitap oku', 'sayfa', blue, 'okuma', 'reading'),
  preset('mind', '📔', 'Günlük yaz', 'sayfa', purple, 'günce'),
  preset('mind', '🙏', 'Şükret', 'kez', pink, 'minnet teşekkür'),
  preset('health', '🦷', 'Diş ipi kullan', 'kez', teal, 'ağız bakım'),
  preset('food', '💧', 'Daha çok su iç', 'bardak', blue, 'sıvı', 'water'),
  preset('order', '🎯', 'Günün önceliklerini belirle', 'adet', red, 'plan hedef'),
  preset('sport', '💪', 'Spor salonuna git', 'dakika', orange, 'gym fitness egzersiz'),
  preset('mind', '😊', 'Bugünle ilgili üç olumlu şey yaz', 'adet', pink, 'pozitif günlük'),
  preset('health', '💊', 'Vitamin al', 'adet', green, 'takviye multivitamin'),
  preset('mind', '🤲', 'Dua et', 'dakika', purple, 'ibadet namaz'),
  preset('health', '🪥', 'Sabah diş fırçala', 'kez', teal, 'ağız bakım'),
  preset('learn', '📝', 'Ders çalış', 'dakika', blue, 'okul sınav öğren'),
  preset('order', '🛏️', 'Yatağını topla', 'kez', gray, 'düzen'),
  preset('quit', '🍬', 'Tatlı yeme', 'kez', red, 'şeker bırak'),
  preset('sport', '🤸', 'Esneme yap', 'dakika', teal, 'germe spor'),
  preset('food', '🍳', 'Kahvaltı yap', 'kez', orange, 'beslenme yemek'),
  preset('health', '🪥', 'Akşam diş fırçala', 'kez', teal, 'ağız bakım gece'),
  preset('quit', '🚭', 'Sigara içme', 'kez', red, 'tütün bırak'),
  preset('health', '🚿', 'Soğuk duş al', 'dakika', blue, 'banyo'),
  preset('health', '⚖️', 'Tartıl', 'kilo', gray, 'kilo takip'),
  preset('sport', '🏃', 'Koş', 'km', orange, 'koşu spor', 'run'),
  preset('sport', '🚶', 'Yürü', 'dakika', green, 'yürüyüş spor dışarı'),
  preset('sport', '💪', 'Şınav çek', 'adet', orange, 'spor egzersiz'),
  preset('quit', '🥤', 'Gazlı içecek içme', 'kez', red, 'kola bırak'),
  preset('sport', '🧘', 'Yoga yap', 'dakika', teal, 'spor esneme'),
  preset('learn', '🗣️', 'Yabancı dil konuşmayı öğren', 'dakika', blue, 'ingilizce pratik'),
  preset('order', '🧹', '15 dakika temizlik yap', 'dakika', gray, 'ev düzen'),
  preset('mind', '✨', 'Olumlama yap', 'adet', pink, 'pozitif'),
  preset('sleep', '🌙', 'Gece yarısından önce uyu', 'kez', purple, 'uyku yat'),
  preset('order', '📥', 'E-posta kutusunu sıfırla', 'kez', gray, 'mail inbox iş'),
  preset('food', '🫘', 'Yavaş karbonhidrat diyeti yap', 'kez', green, 'slow carb beslenme'),
  preset('social', '👋', 'Arkadaşlarınla iletişimde kal', 'kez', pink, 'ara sosyal'),
  preset('health', '💊', 'İlacını al', 'adet', red, 'sağlık hap'),
  preset('order', '💰', 'Para biriktir', 'lira', green, 'tasarruf birikim'),
  preset('quit', '🍔', 'Fast food yeme', 'kez', red, 'hazır yemek hamburger bırak'),
  preset('order', '✅', 'Yapılacaklar listesi yaz', 'kez', blue, 'plan todo'),
  preset('learn', '✍️', 'Yazı yaz', 'dakika', purple, 'yazma alışkanlığı'),
  preset('sport', '👟', '10.000 adım at', 'adım', green, 'yürü yürüyüş'),
  preset('sleep', '📵', "Saat 22'den sonra ekrana bakma", 'kez', gray, 'telefon gece bırak'),
  preset('learn', '🎸', 'Müzik aleti çal', 'dakika', purple, 'enstrüman gitar piyano pratik'),
  preset('quit', '💅', 'Tırnak yeme', 'kez', red, 'bırak'),
  preset('health', '🧍', 'Dik dur', 'kez', teal, 'duruş postür sırt'),
  preset('mind', '📜', 'Kutsal kitap oku', 'sayfa', purple, 'kuran incil ibadet'),
  preset('social', '👨‍👩‍👧', 'Çocuklarınla kaliteli zaman geçir', 'dakika', pink, 'aile'),
  preset('food', '🍽️', 'Yediklerini kaydet', 'kez', green, 'beslenme takip'),
  preset('quit', '🛡️', 'NoFap', 'kez', gray, 'pmo mastürbasyon bırak'),
  preset('learn', '💡', 'Yeni bir şey öğren', 'adet', blue, 'bilgi'),
  preset('mind', '🌸', 'Durup hayatın tadını çıkar', 'dakika', pink, 'keyif mola'),
  preset('social', '📞', 'Anneni ya da babanı ara', 'kez', pink, 'aile telefon'),
  preset('quit', '☕', 'Kahve içme', 'kez', red, 'kafein bırak'),
  preset('food', '🚰', 'Güne su içerek başla', 'bardak', blue, 'sabah', 'water'),
  preset('food', '⏳', 'Aralıklı oruç tut', 'saat', green, 'intermittent fasting diyet'),
  preset('food', '🥦', 'Daha çok sebze ve meyve ye', 'adet', green, 'beslenme'),
  preset('quit', '🍭', 'Şeker yeme', 'kez', red, 'tatlı bırak'),
  preset('social', '❤️', 'Eşine onu sevdiğini söyle', 'kez', pink, 'ilişki sevgi'),
  preset('sleep', '🔔', 'Alarm ilk çaldığında kalk', 'kez', orange, 'uyan sabah erteleme zamanında'),
  preset('sleep', '😴', 'En az 8 saat uyu', 'saat', purple, 'uyku'),
  preset('order', '📦', 'Fazlalıklardan kurtul', 'adet', gray, 'sadeleş düzen dağınıklık'),
  preset('learn', '🎤', 'TED konuşması izle', 'adet', red, 'video öğren'),
  preset('food', '🥕', 'Vejetaryen beslen', 'kez', green, 'et yeme'),
  preset('learn', '🦉', 'Duolingo çalış', 'dakika', green, 'dil ingilizce'),
  preset('social', '👂', 'Konuştuğundan çok dinle', 'kez', teal, 'iletişim'),
  preset('sport', '🏋️', 'Ağırlık kaldır', 'kilo', orange, 'spor fitness antrenman', 'strength'),
  preset('food', '🍲', 'Akşam yemeği pişir', 'kez', orange, 'yemek yap'),
  preset('food', '🔢', 'Kalori say', 'kalori', green, 'diyet beslenme'),
  preset('order', '📧', 'Kahvaltıdan önce e-postaya bakma', 'kez', gray, 'mail sabah bırak'),
  preset('social', '🎁', 'Karşılıksız bir iyilik yap', 'adet', pink, 'nezaket yardım'),
  preset('learn', '🎨', 'Resim çiz', 'dakika', purple, 'çizim sanat'),
  preset('sport', '🌿', 'Açık havada zaman geçir', 'dakika', green, 'doğa dışarı'),
  preset('food', '🍱', 'İşe öğle yemeği götür', 'kez', orange, 'yemek tasarruf'),
  preset('social', '💬', 'En az bir yabancıyla konuş', 'adet', teal, 'sosyal tanış'),
  preset('mind', '📔', 'Şükran günlüğü tut', 'kez', pink, 'minnet şükret'),
  preset('quit', '🔒', 'Pornografi izleme', 'kez', gray, 'porno pmo bırak'),
  preset('learn', '🎧', 'Podcast dinle', 'dakika', purple, 'ses öğren'),
  preset('sport', '🔥', 'Mekik çek', 'adet', orange, 'karın spor egzersiz'),
  preset('quit', '📱', "Facebook'a girme", 'kez', gray, 'sosyal medya internet bırak'),
];

// Listeden çıkarıldı, ama daha önce eklenmiş kayıtlar tek dokunuşla işaretlenmeye devam etsin.
const REMOVED_SKIP_AMOUNT = ["6.30'da kalk", 'Zamanında uyan', 'Beş dakikalık günlük yaz'];

/** Bu isim, hazır listede miktar sorulmayan bir alışkanlık mı? */
export function isSkipAmountPreset(name: string): boolean {
  return (
    REMOVED_SKIP_AMOUNT.includes(name) ||
    HABIT_PRESETS.some((item) => item.skipAmount && item.name === name)
  );
}

/** Şablonlar gelmeden önce eklenmiş alışkanlığın detay türü */
export function getPresetTemplate(name: string, unit: string): TemplateId {
  const match = HABIT_PRESETS.find((item) => item.name === name && item.unit === unit);
  return match?.template ?? 'amount';
}

const FOLD: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  Ş: 's',
  ş: 's',
  Ğ: 'g',
  ğ: 'g',
  Ü: 'u',
  ü: 'u',
  Ö: 'o',
  ö: 'o',
  Ç: 'c',
  ç: 'c',
};

/** Büyük/küçük harf ve Türkçe karakter farkını yok sayar: "ŞINAV" → "sinav" */
export function fold(text: string): string {
  return text.replace(/[İIıŞşĞğÜüÖöÇç]/g, (letter) => FOLD[letter]).toLowerCase();
}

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
  const inName = (item: HabitPreset) => words.every((word) => fold(item.name).includes(word));
  const inAll = (item: HabitPreset) =>
    words.every((word) => fold(`${item.name} ${item.keywords}`).includes(word));
  return [
    ...HABIT_PRESETS.filter(inName),
    ...HABIT_PRESETS.filter((item) => !inName(item) && inAll(item)),
  ];
}
