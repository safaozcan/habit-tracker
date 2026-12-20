import type { HabitDraft } from './storage';
import type { TemplateId } from './templates';
import { HABIT_COLORS } from './theme';

/**
 * Coach.me uygulamasında en çok takip edilen alışkanlıklar, popülerlik sırasıyla.
 * Kaynak: Tony Stubblebine, "The 101 Best Habits to Track"
 * https://readmedium.com/top-100-habits-to-track-in-2018-4940bf459d5
 * Aynı anlama gelen ya da yalnızca süre/saat farkı olan maddeler çıkarıldı.
 */
export type HabitPreset = Omit<HabitDraft, 'weeklyTarget' | 'dailyTarget'> & {
  /** Aramada isimle birlikte bakılan eş anlamlılar */
  keywords: string;
};

const [purple, blue, teal, green, orange, red, pink, gray] = HABIT_COLORS.map((item) => item.hex);

const preset = (
  emoji: string,
  name: string,
  unit: string,
  color: string,
  keywords = '',
  template: TemplateId = 'amount',
): HabitPreset => ({
  emoji,
  name,
  unit,
  color,
  // "kez" ile sayılanlar yapıldı/yapılmadı türündedir; miktar sormaya gerek yok.
  skipAmount: unit === 'kez',
  template,
  keywords,
});

export const HABIT_PRESETS: HabitPreset[] = [
  preset('🧘', 'Meditasyon yap', 'dakika', purple, 'farkındalık nefes'),
  preset('🏋️', 'Egzersiz yap', 'dakika', orange, 'spor hareket antrenman'),
  preset('🍷', 'Alkol içme', 'kez', red, 'içki bırak'),
  preset('🌅', 'Erken kalk', 'kez', orange, 'uyan sabah'),
  preset('📚', 'Kitap oku', 'sayfa', blue, 'okuma', 'reading'),
  preset('📔', 'Günlük yaz', 'sayfa', purple, 'günce'),
  preset('🙏', 'Şükret', 'kez', pink, 'minnet teşekkür'),
  preset('🦷', 'Diş ipi kullan', 'kez', teal, 'ağız bakım'),
  preset('💧', 'Daha çok su iç', 'bardak', blue, 'sıvı', 'water'),
  preset('🎯', 'Günün önceliklerini belirle', 'adet', red, 'plan hedef'),
  preset('💪', 'Spor salonuna git', 'dakika', orange, 'gym fitness egzersiz'),
  preset('😊', 'Bugünle ilgili üç olumlu şey yaz', 'adet', pink, 'pozitif günlük'),
  preset('💊', 'Vitamin al', 'adet', green, 'takviye multivitamin'),
  preset('🤲', 'Dua et', 'dakika', purple, 'ibadet namaz'),
  preset('🪥', 'Sabah diş fırçala', 'kez', teal, 'ağız bakım'),
  preset('📝', 'Ders çalış', 'dakika', blue, 'okul sınav öğren'),
  preset('🛏️', 'Yatağını topla', 'kez', gray, 'düzen'),
  preset('🍬', 'Tatlı yeme', 'kez', red, 'şeker bırak'),
  preset('🤸', 'Esneme yap', 'dakika', teal, 'germe spor'),
  preset('🍳', 'Kahvaltı yap', 'kez', orange, 'beslenme yemek'),
  preset('🪥', 'Akşam diş fırçala', 'kez', teal, 'ağız bakım gece'),
  preset('🚭', 'Sigara içme', 'kez', red, 'tütün bırak'),
  preset('🚿', 'Soğuk duş al', 'dakika', blue, 'banyo'),
  preset('⚖️', 'Tartıl', 'kilo', gray, 'kilo takip'),
  preset('🏃', 'Koş', 'km', orange, 'koşu spor', 'run'),
  preset('🚶', 'Yürü', 'dakika', green, 'yürüyüş spor dışarı'),
  preset('💪', 'Şınav çek', 'adet', orange, 'spor egzersiz'),
  preset('🥤', 'Gazlı içecek içme', 'kez', red, 'kola bırak'),
  preset('🧘', 'Yoga yap', 'dakika', teal, 'spor esneme'),
  preset('🗣️', 'Yabancı dil konuşmayı öğren', 'dakika', blue, 'ingilizce pratik'),
  preset('🧹', '15 dakika temizlik yap', 'dakika', gray, 'ev düzen'),
  preset('✨', 'Olumlama yap', 'adet', pink, 'pozitif'),
  preset('🌙', 'Gece yarısından önce uyu', 'kez', purple, 'uyku yat'),
  preset('📥', 'E-posta kutusunu sıfırla', 'kez', gray, 'mail inbox iş'),
  preset('🫘', 'Yavaş karbonhidrat diyeti yap', 'kez', green, 'slow carb beslenme'),
  preset('👋', 'Arkadaşlarınla iletişimde kal', 'kez', pink, 'ara sosyal'),
  preset('💊', 'İlacını al', 'adet', red, 'sağlık hap'),
  preset('💰', 'Para biriktir', 'lira', green, 'tasarruf birikim'),
  preset('🍔', 'Fast food yeme', 'kez', red, 'hazır yemek hamburger bırak'),
  preset('✅', 'Yapılacaklar listesi yaz', 'kez', blue, 'plan todo'),
  preset('✍️', 'Yazı yaz', 'dakika', purple, 'yazma alışkanlığı'),
  preset('👟', '10.000 adım at', 'adım', green, 'yürü yürüyüş'),
  preset('📵', "Saat 22'den sonra ekrana bakma", 'kez', gray, 'telefon gece bırak'),
  preset('🎸', 'Müzik aleti çal', 'dakika', purple, 'enstrüman gitar piyano pratik'),
  preset('💅', 'Tırnak yeme', 'kez', red, 'bırak'),
  preset('🧍', 'Dik dur', 'kez', teal, 'duruş postür sırt'),
  preset('📜', 'Kutsal kitap oku', 'sayfa', purple, 'kuran incil ibadet'),
  preset('👨‍👩‍👧', 'Çocuklarınla kaliteli zaman geçir', 'dakika', pink, 'aile'),
  preset('🍽️', 'Yediklerini kaydet', 'kez', green, 'beslenme takip'),
  preset('🛡️', 'NoFap', 'kez', gray, 'pmo mastürbasyon bırak'),
  preset('💡', 'Yeni bir şey öğren', 'adet', blue, 'bilgi'),
  preset('🌸', 'Durup hayatın tadını çıkar', 'dakika', pink, 'keyif mola'),
  preset('📞', 'Anneni ya da babanı ara', 'kez', pink, 'aile telefon'),
  preset('☕', 'Kahve içme', 'kez', red, 'kafein bırak'),
  preset('🚰', 'Güne su içerek başla', 'bardak', blue, 'sabah', 'water'),
  preset('⏳', 'Aralıklı oruç tut', 'saat', green, 'intermittent fasting diyet'),
  preset('🥦', 'Daha çok sebze ve meyve ye', 'adet', green, 'beslenme'),
  preset('🍭', 'Şeker yeme', 'kez', red, 'tatlı bırak'),
  preset('❤️', 'Eşine onu sevdiğini söyle', 'kez', pink, 'ilişki sevgi'),
  preset('🔔', 'Alarm ilk çaldığında kalk', 'kez', orange, 'uyan sabah erteleme zamanında'),
  preset('😴', 'En az 8 saat uyu', 'saat', purple, 'uyku'),
  preset('📦', 'Fazlalıklardan kurtul', 'adet', gray, 'sadeleş düzen dağınıklık'),
  preset('🎤', 'TED konuşması izle', 'adet', red, 'video öğren'),
  preset('🥕', 'Vejetaryen beslen', 'kez', green, 'et yeme'),
  preset('🦉', 'Duolingo çalış', 'dakika', green, 'dil ingilizce'),
  preset('👂', 'Konuştuğundan çok dinle', 'kez', teal, 'iletişim'),
  preset('🏋️', 'Ağırlık kaldır', 'kilo', orange, 'spor fitness antrenman', 'strength'),
  preset('🍲', 'Akşam yemeği pişir', 'kez', orange, 'yemek yap'),
  preset('🔢', 'Kalori say', 'kalori', green, 'diyet beslenme'),
  preset('📧', 'Kahvaltıdan önce e-postaya bakma', 'kez', gray, 'mail sabah bırak'),
  preset('🎁', 'Karşılıksız bir iyilik yap', 'adet', pink, 'nezaket yardım'),
  preset('🎨', 'Resim çiz', 'dakika', purple, 'çizim sanat'),
  preset('🌿', 'Açık havada zaman geçir', 'dakika', green, 'doğa dışarı'),
  preset('🍱', 'İşe öğle yemeği götür', 'kez', orange, 'yemek tasarruf'),
  preset('💬', 'En az bir yabancıyla konuş', 'adet', teal, 'sosyal tanış'),
  preset('📔', 'Şükran günlüğü tut', 'kez', pink, 'minnet şükret'),
  preset('🔒', 'Pornografi izleme', 'kez', gray, 'porno pmo bırak'),
  preset('🎧', 'Podcast dinle', 'dakika', purple, 'ses öğren'),
  preset('🔥', 'Mekik çek', 'adet', orange, 'karın spor egzersiz'),
  preset('📱', "Facebook'a girme", 'kez', gray, 'sosyal medya internet bırak'),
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
