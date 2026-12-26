import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocales } from 'expo-localization';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { createBackup, type Backup } from './backup';
import type { CardPart } from './cardParts';
import { changeDailyTarget, changeGoal, pauseFrom, resumeFrom } from './goals';
import { resolveHabitColor } from './habitColors';
import { DEFAULT_LANGUAGE_CHOICE, resolveLanguage, setLanguage, useT, type Language, type LanguageChoice } from './i18n';
import type { CustomMuscles } from './muscles';
import { useReminders } from './notifications';
import { DEFAULT_PALETTE_ID, getPalette, getTheme, type Palette, type PaletteId } from './palettes';
import { habitName } from './habitName';
import { isSameName } from './presets';
import { addAmount, completeDay } from './quickAdd';
import { getDetailAmount, rejudgeDay, setNote, setRecord, type DayRecord } from './records';
import { hasHistory } from './stats';
import {
  loadHabits,
  loadHiddenParts,
  loadLanguageChoice,
  loadPaletteId,
  loadSetupDone,
  keepBeforeRestore,
  loadThemeMode,
  needsSetup,
  removeFromBackups,
  saveHabits,
  saveHiddenParts,
  saveLanguageChoice,
  savePaletteId,
  saveSetupDone,
  saveThemeMode,
  type Habit,
  type HabitDraft,
  type ThemeMode,
} from './storage';
import { localizeDetails, type Details } from './templates';
import type { Theme } from './theme';
import { useToday } from './useToday';

type HabitsValue = {
  /** Takibi süren alışkanlıklar */
  habits: Habit[];
  /** Silinenler dahil hepsi; özetler içindir. */
  allHabits: Habit[];
  today: string;
  theme: Theme;
  /** Seçili görünüm koyu mu? Gece teması açık görünümde de koyu olduğu için theme.dark'tan ayrıdır. */
  isDark: boolean;
  themeMode: ThemeMode;
  selectThemeMode: (mode: ThemeMode) => void;
  /** Ayarlardaki seçim: Sistem, Türkçe ya da English */
  languageChoice: LanguageChoice;
  selectLanguage: (choice: LanguageChoice) => void;
  /** Seçimden bulunan etkin dil */
  language: Language;
  palette: Palette;
  selectPalette: (id: PaletteId) => void;
  /** Ana ekrandaki bütün kartlarda gizlenen bölümler */
  hiddenParts: CardPart[];
  setPartVisible: (part: CardPart, visible: boolean) => void;
  /** Yeni kişiye sayfalardan önce ilk kurulum gösterilir. */
  showSetup: boolean;
  finishSetup: () => void;
  /** Bütün alışkanlıkların ve ayarların yedek dosyasına yazılacak metni */
  getBackup: () => string;
  /** Yedeği şu anki alışkanlıkların ve ayarların yerine koyar. */
  restoreBackup: (backup: Backup) => Promise<void>;
  /** Aynı isimde takibi süren bir alışkanlık varsa eklemez. */
  addHabit: (draft: HabitDraft) => void;
  /** Silinmiş alışkanlığı geçmişiyle geri getirir ve yeni ayarlarını uygular. */
  restoreHabit: (id: string, draft: HabitDraft) => void;
  updateHabit: (id: string, draft: HabitDraft) => void;
  /** Verilen alışkanlıkları bu sıraya dizer; listede olmayanların yeri değişmez. */
  reorderHabits: (ids: string[]) => void;
  /** Verilen günden itibaren ara verir ya da araya o gün son verir. */
  setPaused: (id: string, day: string, paused: boolean) => void;
  /** Takibi bitirir; geçmiş kayıtlar özetler için saklanır. */
  deleteHabit: (id: string) => void;
  /** Silinmiş bir alışkanlığı özetlerde gizler ya da yeniden gösterir. */
  setHidden: (id: string, hidden: boolean) => void;
  /** Silinmiş bir alışkanlığı bütün kayıtlarıyla kalıcı olarak siler; geri alınamaz. */
  removeHabit: (id: string) => void;
  /** Günü miktarını günlük hedefe tamamlayarak işaretler ya da işaretini detaylarıyla birlikte kaldırır. */
  markDay: (id: string, day: string, done: boolean) => void;
  /** Günün miktarına ekler; günlük hedefe ulaşınca gün yapıldı sayılır. */
  addToDay: (id: string, day: string, step: number) => void;
  /** Günün notunu kaydeder; boş yazı notu siler. İşareti değiştirmez. */
  saveNote: (id: string, day: string, note: string) => void;
  /** Günün detaylarını kaydeder; günlük hedefin altında kalmıyorsa gün yapıldı sayılır. */
  /** @param muscles Bu sırada kas grubu seçilen hareketler */
  saveDetails: (id: string, day: string, details: Details, muscles?: CustomMuscles) => void;
};

/** Formdaki ayarları uygular; eski günler eski hedefiyle kalır. */
function applyDraft(habit: Habit, draft: HabitDraft, today: string): Habit {
  const changed = changeDailyTarget(habit, draft.dailyTarget, today);
  return rejudgeDay(habit, { ...changeGoal(changed, draft, today), ...draft }, today);
}

const HabitsContext = createContext<HabitsValue | null>(null);

export function useHabits(): HabitsValue {
  const value = useContext(HabitsContext);
  if (!value) throw new Error('useHabits must be used inside HabitsProvider');
  return value;
}

type ProviderProps = PropsWithChildren<{
  /** İlk okuma bitince çağrılır; okunamamış olsa da. */
  onLoaded?: () => void;
}>;

/** Veriler yüklenene kadar sayfalar yerine yükleniyor/hata ekranını gösterir. */
export function HabitsProvider({ children, onLoaded }: ProviderProps) {
  const today = useToday();
  const { t } = useT();
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [languageChoice, setLanguageChoice] = useState<LanguageChoice>(DEFAULT_LANGUAGE_CHOICE);
  const [paletteId, setPaletteId] = useState<PaletteId>(DEFAULT_PALETTE_ID);
  const [hiddenParts, setHiddenParts] = useState<CardPart[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [showSetup, setShowSetup] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  // Diskte zaten bulunan liste; yalnızca ondan farklı olan değişiklikler yazılır.
  const persisted = useRef<Habit[] | null>(null);

  // useLocales, Android'de uygulama ön plana dönünce telefon dilini tazeler.
  const deviceCodes = useLocales().map((locale) => locale.languageCode);
  const language = resolveLanguage(languageChoice, deviceCodes);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const theme = getTheme(paletteId, isDark);
  const palette = getPalette(paletteId);

  // Sayfalar renkleri seçili paletteki, hazır seçenekleri seçili dildeki karşılığıyla görür; kayıtlar değişmez.
  const localized = useMemo(
    () =>
      habits.map((habit) => ({
        ...habit,
        details:
          habit.details &&
          Object.fromEntries(
            Object.entries(habit.details).map(([day, details]) => [day, localizeDetails(details, language)]),
          ),
      })),
    [habits, language],
  );
  const allHabits = useMemo(
    () => localized.map((habit) => ({ ...habit, color: resolveHabitColor(habit.color, palette) })),
    [localized, palette],
  );

  const load = useCallback(
    () =>
      Promise.all([
        loadHabits(),
        loadThemeMode(),
        loadLanguageChoice(),
        loadPaletteId(),
        // Görünüm ayarı okunamazsa alışkanlıklar yine de açılsın.
        loadHiddenParts().catch(() => []),
        loadSetupDone(),
      ])
        .then(([storedHabits, storedMode, storedLanguage, storedPalette, storedParts, setupDone]) => {
          persisted.current = storedHabits;
          setHabits(storedHabits);
          setThemeMode(storedMode);
          setLanguageChoice(storedLanguage);
          setPaletteId(storedPalette);
          setHiddenParts(storedParts);
          setShowSetup(needsSetup(setupDone, storedHabits.length));
          // Var olan kullanıcı, bütün alışkanlıklarını sonradan silse de kurulumu görmez.
          if (!setupDone && storedHabits.length > 0) saveSetupDone().catch(() => {});
          setStatus('ready');
        })
        // Okunamayan verinin üzerine boş liste yazmamak için burada duruyoruz.
        .catch(() => setStatus('error')),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (status !== 'loading') onLoaded?.();
  }, [status, onLoaded]);

  useEffect(() => {
    if (status !== 'ready' || persisted.current === habits) return;
    persisted.current = habits;
    saveHabits(habits).catch(() =>
      Alert.alert(t('data.saveFailedTitle'), t('data.saveFailedMessage')),
    );
  }, [habits, status, t]);

  // Yerleşim efekti, ekranlar boyanmadan dili uygular; ilk ekran doğru dilde açılır.
  useLayoutEffect(() => setLanguage(language), [language]);

  useReminders(status === 'ready' ? habits : null, language);

  if (status !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        {status === 'loading' ? (
          <ActivityIndicator color={theme.muted} />
        ) : (
          <>
            <Text style={[styles.title, { color: theme.text }]}>{t('data.loadFailedTitle')}</Text>
            <Text style={[styles.text, { color: theme.muted }]}>
              {t('data.loadFailedMessage')}
            </Text>
            <Pressable
              onPress={() => {
                setStatus('loading');
                load();
              }}
              accessibilityRole="button"
              style={[styles.retry, { backgroundColor: theme.accent }]}
            >
              <Text style={[styles.retryText, { color: theme.onAccent }]}>{t('data.retry')}</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  /** Günün kaydını değiştirir; null dönerse kayıt silinir. */
  const changeDay = (
    id: string,
    day: string,
    change: (habit: Habit) => DayRecord | null,
  ) =>
    setHabits((current) =>
      current.map((habit) => (habit.id === id ? setRecord(habit, day, change(habit)) : habit)),
    );

  const selectThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    saveThemeMode(mode).catch(() => {});
  };

  const selectLanguage = (choice: LanguageChoice) => {
    setLanguageChoice(choice);
    // Yedek yüklenince çıkan pencere de yeni dilde olsun diye ekranların çizilmesi beklenmez.
    setLanguage(resolveLanguage(choice, deviceCodes));
    saveLanguageChoice(choice).catch(() => {});
  };

  const selectPalette = (id: PaletteId) => {
    setPaletteId(id);
    savePaletteId(id).catch(() => {});
  };

  const changeHiddenParts = (parts: CardPart[]) => {
    setHiddenParts(parts);
    saveHiddenParts(parts).catch(() => {});
  };

  const value: HabitsValue = {
    habits: allHabits.filter((habit) => !habit.deletedOn),
    allHabits,
    today,
    theme,
    isDark,
    themeMode,
    selectThemeMode,
    languageChoice,
    selectLanguage,
    language,
    palette,
    selectPalette,
    hiddenParts,
    setPartVisible: (part, visible) => {
      const others = hiddenParts.filter((item) => item !== part);
      changeHiddenParts(visible ? others : [...others, part]);
    },
    showSetup,
    finishSetup: () => {
      setShowSetup(false);
      saveSetupDone().catch(() => {});
    },
    // Kayıtlı renkler yazılır; `allHabits` seçili paletteki karşılıklarını taşır.
    getBackup: () =>
      createBackup(habits, { themeMode, language: languageChoice, palette: paletteId, hiddenParts }, today),
    restoreBackup: async (backup) => {
      await keepBeforeRestore(habits);
      setHabits(backup.habits);
      const { settings } = backup;
      if (settings.themeMode) selectThemeMode(settings.themeMode);
      if (settings.language) selectLanguage(settings.language);
      if (settings.palette) selectPalette(settings.palette);
      if (settings.hiddenParts) changeHiddenParts(settings.hiddenParts);
    },
    addHabit: (draft) =>
      setHabits((current) =>
        // Kaydet'e hızlıca iki kez dokunulsa da tek kayıt oluşsun.
        current.some((habit) => !habit.deletedOn && isSameName(habitName(habit), draft.name))
          ? current
          : [
              ...current,
              {
                ...draft,
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                createdOn: today,
                done: {},
              },
            ],
      ),
    restoreHabit: (id, draft) =>
      setHabits((current) =>
        current.map((habit) =>
          habit.id === id
            ? { ...applyDraft(habit, draft, today), deletedOn: undefined, hidden: undefined }
            : habit,
        ),
      ),
    updateHabit: (id, draft) =>
      setHabits((current) =>
        current.map((habit) => {
          if (habit.id !== id) return habit;
          // Formda renge dokunulmadıysa paletteki karşılığı değil, asıl renk saklansın.
          const sameColor = draft.color === resolveHabitColor(habit.color, palette);
          return {
            ...applyDraft(habit, draft, today),
            color: sameColor ? habit.color : draft.color,
          };
        }),
      ),
    reorderHabits: (ids) =>
      setHabits((current) => {
        const queue = ids.flatMap((id) => current.find((habit) => habit.id === id) ?? []);
        const moving = new Set(queue);
        return current.map((habit) => (moving.has(habit) ? queue.shift()! : habit));
      }),
    setPaused: (id, day, paused) =>
      setHabits((current) =>
        current.map((habit) => {
          if (habit.id !== id) return habit;
          return paused ? pauseFrom(habit, day) : resumeFrom(habit, day);
        }),
      ),
    deleteHabit: (id) =>
      setHabits((current) =>
        current.flatMap((habit) => {
          if (habit.id !== id) return [habit];
          // Geri getirilirse ara verilmiş olarak dönmesin.
          const deleted = { ...resumeFrom(habit, today), deletedOn: today };
          // Aynı gün eklenip hiç yapılmadan silinenin saklanacak geçmişi yoktur.
          return hasHistory(deleted, today) ? [deleted] : [];
        }),
      ),
    setHidden: (id, hidden) =>
      setHabits((current) =>
        current.map((habit) => (habit.id === id ? { ...habit, hidden } : habit)),
      ),
    removeHabit: (id) => {
      // Takibi süren bir alışkanlık yanlışlıkla bu yoldan silinmesin.
      setHabits((current) => current.filter((habit) => habit.id !== id || !habit.deletedOn));
      removeFromBackups(id).catch(() => {});
    },
    markDay: (id, day, done) =>
      changeDay(id, day, (habit) => (done ? completeDay(habit, day) : null)),
    addToDay: (id, day, step) => changeDay(id, day, (habit) => addAmount(habit, day, step)),
    saveNote: (id, day, note) =>
      setHabits((current) =>
        current.map((habit) => (habit.id === id ? setNote(habit, day, note) : habit)),
      ),
    saveDetails: (id, day, details, muscles) => {
      changeDay(id, day, (habit) => {
        const amount = getDetailAmount(habit, day, details);
        const empty = Object.keys(details.values).length === 0;
        return empty || details.template === 'amount' ? { amount } : { amount, details };
      });
      if (muscles) {
        setHabits((current) =>
          current.map((habit) =>
            habit.id === id ? { ...habit, muscles: { ...habit.muscles, ...muscles } } : habit,
          ),
        );
      }
    },
  };

  return <HabitsContext.Provider value={value}>{children}</HabitsContext.Provider>;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  text: { fontSize: 16, textAlign: 'center' },
  retry: { borderRadius: 28, paddingHorizontal: 26, paddingVertical: 16, marginTop: 16 },
  retryText: { fontSize: 16, fontWeight: '700' },
});
