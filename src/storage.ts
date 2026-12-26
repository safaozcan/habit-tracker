import AsyncStorage from '@react-native-async-storage/async-storage';

import { CARD_PARTS, type CardPart } from './cardParts';
import { toKey } from './dates';
import { LANGUAGES, type LanguageChoice } from './i18n/languages';
import type { CustomMuscles } from './muscles';
import { getPalette, type PaletteId } from './palettes';
import { findPresetId, getPresetTemplate, isSkipAmountPreset } from './presets';
import { hasOldExercises, upgradeDetails, type Details, type TemplateId } from './templates';
import { isTimesUnit } from './units';

/** Haftalık hedef */
export type Goal = {
  /** Haftada hedeflenen gün sayısı (1-7) */
  weeklyTarget: number;
  /**
   * Yapılacağı belirli günler, sıralı: Pazartesi 0, Pazar 6. Yoksa haftanın herhangi günleridir.
   * Varsa `weeklyTarget` bu günlerin sayısıdır.
   */
  weekdays?: number[];
};

/** Günlük miktar hedefi; seçilmediyse yoktur. */
export type DailyTarget = { dailyTarget?: number };

/** Güne göre saat: { 0: "08:00" }; Pazartesi 0, Pazar 6 */
export type DayTimes = Partial<Record<number, string>>;

/** Tek saat ("20:00", planlı her gün) ya da seçilen günlerin saatleri */
export type ReminderTimes = string | DayTimes;

export type Habit = Goal & {
  id: string;
  /** Kaydedildiği andaki ad. `presetId` varsa gösterimde etkin dildeki hazır ad kullanılır. */
  name: string;
  /** Adı hazır alışkanlığı izliyorsa onun kalıcı kimliği; kullanıcı adı değiştirirse kalkar. */
  presetId?: string;
  emoji: string;
  color: string;
  /** Ölçü birimi: "dakika", "kilo"... */
  unit: string;
  /** Miktar sorulmadan tek dokunuşla işaretlenir; yapılan güne 1 yazılır. */
  skipAmount: boolean;
  /** Gün için girilebilecek detayların türü */
  template: TemplateId;
  /** Değiştirilmiş eski hedefler, eskiden yeniye. until: geçerli olduğu son gün */
  goalHistory?: (Goal & { until: string })[];
  /** Ara verilen aralıklar, eskiden yeniye; iki uç da dahildir. `to` yoksa ara sürüyor. */
  pauses?: { from: string; to?: string }[];
  /** İsteğe bağlı günlük miktar hedefi, `unit` cinsinden. Gün, hedefe ulaşınca yapıldı sayılır. */
  dailyTarget?: number;
  /** Değiştirilmiş eski günlük hedefler, eskiden yeniye. until: geçerli olduğu son gün */
  dailyTargetHistory?: (DailyTarget & { until: string })[];
  /** Birikim alışkanlığında ulaşılmak istenen toplam, `unit` cinsinden */
  savingsGoal?: number;
  /** Karttaki "+" düğmesinin eklediği miktar. 0: düğme yok; seçilmediyse birime göre belirlenir. */
  quickAdd?: number;
  /** Yapılmadıysa bildirim gelecek saat. Yoksa hatırlatılmaz. */
  reminder?: ReminderTimes;
  /** Eklendiği gün */
  createdOn: string;
  /** Silindiği gün. Silinenler Bugün'de görünmez, geçmişleri özetlerde kalır. */
  deletedOn?: string;
  /** Silinen alışkanlık özetlerde de gizlensin mi? */
  hidden?: boolean;
  /** Yapılan günler ve toplam miktar: { "2026-01-31": 30 }. Miktar girilmediyse 0. */
  done: Record<string, number>;
  /** Günlük hedefin altında kalan, yapıldı sayılmayan günlerin miktarı. Bir gün ya burada ya `done` içindedir. */
  partial?: Record<string, number>;
  /** Detay girilen günler. Yalnızca tek miktar girilenler burada değil, `done` içindedir. */
  details?: Record<string, Details>;
  /** Kullanıcının kendi eklediği hareketler için seçtiği kas grupları */
  muscles?: CustomMuscles;
  /** Günlere yazılan notlar. Gün yapılmamış olsa da not yazılabilir. */
  notes?: Record<string, string>;
};

export type HabitDraft = Pick<
  Habit,
  | 'name'
  | 'presetId'
  | 'emoji'
  | 'color'
  | 'unit'
  | 'skipAmount'
  | 'template'
  | 'weeklyTarget'
  | 'weekdays'
  | 'dailyTarget'
  | 'quickAdd'
  | 'savingsGoal'
  | 'reminder'
>;

export type ThemeMode = 'system' | 'light' | 'dark';

const HABITS_KEY = 'habits.v1';
/** Detay türleri gelmeden önceki verinin bir defalık yedeği */
const BACKUP_KEY = 'habits.v1.backup';
/** Setler ayrı ayrı girilmeden önceki verinin bir defalık yedeği */
const SETS_BACKUP_KEY = 'habits.v1.backup2';
/** Dosyadan geri yüklemeden hemen önceki veri; yanlış dosya seçilirse kayıtlar büsbütün gitmesin. */
const BEFORE_RESTORE_KEY = 'habits.v1.beforeRestore';
const THEME_KEY = 'theme.v1';
const LANGUAGE_KEY = 'language.v1';
const PALETTE_KEY = 'palette.v1';
const HIDDEN_PARTS_KEY = 'hiddenCardParts.v1';
const SETUP_KEY = 'setupDone.v1';
/** Ayara hiç dokunulmadıysa günler gizlidir; kartlar kısa kalır, daha çoğu ekrana sığar. */
const DEFAULT_HIDDEN_PARTS: CardPart[] = ['days'];

/** Eski sürümlerin kaydı: bazı alanlar yoktu, günler yalnızca "yapıldı" (true) idi. */
export type StoredHabit = Omit<
  Habit,
  'unit' | 'skipAmount' | 'template' | 'weeklyTarget' | 'createdOn' | 'done'
> & {
  unit?: string;
  skipAmount?: boolean;
  /** skipAmount'un eski adı; yalnızca bırakma alışkanlıklarında true idi. */
  quit?: boolean;
  /** Kart görünümü bir ara alışkanlık başına seçiliyordu; artık ortak ve ayrı saklanıyor. */
  hiddenParts?: unknown;
  template?: TemplateId;
  weeklyTarget?: number;
  createdOn?: string;
  done: Record<string, number | true>;
};

function upgrade({ quit, hiddenParts, ...habit }: StoredHabit): Habit {
  const unit = habit.unit ?? 'kez';
  const done = Object.fromEntries(
    Object.entries(habit.done).map(([day, amount]) => [day, amount === true ? 1 : amount]),
  );
  // Kimlikler oluşturulma zamanıyla başlar: "1797710211992-zzv50a"
  const createdAt = Number(habit.id.split('-')[0]) || Date.now();
  return {
    ...habit,
    // Dil özelliğinden önce hazır listeden eklenenler de etkin dilde görünsün.
    presetId: habit.presetId ?? findPresetId(habit.name),
    unit,
    skipAmount: habit.skipAmount ?? (quit || (isTimesUnit(unit) && isSkipAmountPreset(habit.name))),
    template: habit.template ?? getPresetTemplate(habit.name, unit),
    weeklyTarget: habit.weeklyTarget ?? 7,
    createdOn: habit.createdOn ?? toKey(new Date(createdAt)),
    done,
    details: Object.fromEntries(
      Object.entries(habit.details ?? {}).map(([day, details]) => [day, upgradeDetails(details)]),
    ),
  };
}

/** Eski sürümlerin kaydını bugünkü biçime çevirir. */
export function upgradeHabits(stored: StoredHabit[]): Habit[] {
  return stored.map(upgrade);
}

async function backUpOnce(key: string, raw: string): Promise<void> {
  if (!(await AsyncStorage.getItem(key))) await AsyncStorage.setItem(key, raw);
}

export async function loadHabits(): Promise<Habit[]> {
  const raw = await AsyncStorage.getItem(HABITS_KEY);
  if (!raw) return [];
  const stored = JSON.parse(raw) as StoredHabit[];
  if (stored.some((habit) => !habit.template)) await backUpOnce(BACKUP_KEY, raw);
  if (stored.some(({ details }) => Object.values(details ?? {}).some(hasOldExercises))) {
    await backUpOnce(SETS_BACKUP_KEY, raw);
  }
  return upgradeHabits(stored);
}

// Yazmalar sıraya alınır; böylece hızlı dokunuşlarda son durum kalıcı olur.
let queue: Promise<void> = Promise.resolve();

export function saveHabits(habits: Habit[]): Promise<void> {
  const write = () => AsyncStorage.setItem(HABITS_KEY, JSON.stringify(habits));
  queue = queue.then(write, write);
  return queue;
}

/** Geri yükleme bu listenin yerine geçmeden önce onu saklar. */
export async function keepBeforeRestore(habits: Habit[]): Promise<void> {
  if (habits.length > 0) await AsyncStorage.setItem(BEFORE_RESTORE_KEY, JSON.stringify(habits));
}

/** Tamamen silinen alışkanlığı, telefondaki eski kopyalardan da çıkarır. */
export async function removeFromBackups(id: string): Promise<void> {
  for (const key of [BACKUP_KEY, SETS_BACKUP_KEY, BEFORE_RESTORE_KEY]) {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) continue;
    const habits = (JSON.parse(raw) as StoredHabit[]).filter((habit) => habit.id !== id);
    await AsyncStorage.setItem(key, JSON.stringify(habits));
  }
}

export async function loadThemeMode(): Promise<ThemeMode> {
  const mode = await AsyncStorage.getItem(THEME_KEY);
  return mode === 'light' || mode === 'dark' ? mode : 'system';
}

export function saveThemeMode(mode: ThemeMode): Promise<void> {
  return AsyncStorage.setItem(THEME_KEY, mode);
}

/** Kayıtlı geçerli seçim; kayıt yoksa ya da geçersizse null. */
export async function loadStoredLanguageChoice(): Promise<LanguageChoice | null> {
  const stored = await AsyncStorage.getItem(LANGUAGE_KEY);
  if (stored === 'system') return 'system';
  return LANGUAGES.find((lang) => lang.id === stored)?.id ?? null;
}

/** Kayıt yoksa ya da geçersizse telefonun dili izlenir. */
export async function loadLanguageChoice(): Promise<LanguageChoice> {
  return (await loadStoredLanguageChoice()) ?? 'system';
}

/**
 * İlk açılışta dil seçimi: kayıtlı seçim korunur; seçimi olmayan ama alışkanlığı olan (dil özelliğinden
 * önce kurulmuş) kullanıcı Türkçe kalır; yeni kullanıcı telefonun dilini izler.
 */
export function initialLanguageChoice(stored: LanguageChoice | null, hasHabits: boolean): LanguageChoice {
  if (stored) return stored;
  return hasHabits ? 'tr' : 'system';
}

/**
 * Açılıştaki dil seçimi. İlk bulunan seçim saklanır; yoksa yeni kullanıcı, alışkanlık ekledikten sonraki
 * açılışta eski kullanıcı sayılıp Türkçeye geçerdi.
 */
export async function openLanguageChoice(hasHabits: boolean): Promise<LanguageChoice> {
  const stored = await loadStoredLanguageChoice();
  const choice = initialLanguageChoice(stored, hasHabits);
  if (stored === null) await saveLanguageChoice(choice).catch(() => {});
  return choice;
}

export function saveLanguageChoice(choice: LanguageChoice): Promise<void> {
  return AsyncStorage.setItem(LANGUAGE_KEY, choice);
}

/** Kayıt yoksa ya da geçersizse varsayılan palet */
export async function loadPaletteId(): Promise<PaletteId> {
  return getPalette(await AsyncStorage.getItem(PALETTE_KEY)).id;
}

export function savePaletteId(id: PaletteId): Promise<void> {
  return AsyncStorage.setItem(PALETTE_KEY, id);
}

/** Kartlarda gizlenen bölümler. Gizlenenler saklanır; böylece yeni eklenen bölümler açık gelir. */
export async function loadHiddenParts(): Promise<CardPart[]> {
  const raw = await AsyncStorage.getItem(HIDDEN_PARTS_KEY);
  // Ayarlardan kaldırılmış bölümler, eskiden gizlenmiş olsa da yeniden görünür.
  const stored: string[] = raw ? JSON.parse(raw) : DEFAULT_HIDDEN_PARTS;
  return CARD_PARTS.map(({ id }) => id).filter((id) => stored.includes(id));
}

export function saveHiddenParts(parts: CardPart[]): Promise<void> {
  return AsyncStorage.setItem(HIDDEN_PARTS_KEY, JSON.stringify(parts));
}

/** İlk kurulum bitirildi mi? Okunamazsa bitmiş sayılır; kimse ikinci kez görmesin. */
export async function loadSetupDone(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(SETUP_KEY)) !== null;
  } catch {
    return true;
  }
}

export function saveSetupDone(): Promise<void> {
  return AsyncStorage.setItem(SETUP_KEY, 'true');
}

/** İlk kurulum yalnızca yeni kişiye görünür; silinmiş alışkanlıklar da kayıt sayılır. */
export function needsSetup(done: boolean, habitCount: number): boolean {
  return !done && habitCount === 0;
}
