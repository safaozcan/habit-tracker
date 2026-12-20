import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import type { CardPart } from './cardParts';
import { hasHistory } from './stats';
import {
  loadHabits,
  loadHiddenParts,
  loadThemeMode,
  saveHabits,
  saveHiddenParts,
  saveThemeMode,
  type Habit,
  type HabitDraft,
  type ThemeMode,
} from './storage';
import { getTemplate, getTotal, type Details } from './templates';
import { darkTheme, lightTheme, type Theme } from './theme';
import { useToday } from './useToday';

const NEXT_THEME: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };

type HabitsValue = {
  /** Takibi süren alışkanlıklar */
  habits: Habit[];
  /** Silinenler dahil hepsi; özetler içindir. */
  allHabits: Habit[];
  today: string;
  theme: Theme;
  themeMode: ThemeMode;
  cycleTheme: () => void;
  /** Ana ekrandaki bütün kartlarda gizlenen bölümler */
  hiddenParts: CardPart[];
  setPartVisible: (part: CardPart, visible: boolean) => void;
  addHabit: (draft: HabitDraft) => void;
  updateHabit: (id: string, draft: HabitDraft) => void;
  /** Takibi bitirir; geçmiş kayıtlar özetler için saklanır. */
  deleteHabit: (id: string) => void;
  /** Silinmiş bir alışkanlığı özetlerde gizler ya da yeniden gösterir. */
  setHidden: (id: string, hidden: boolean) => void;
  /** Günü detaysız işaretler ya da işaretini detaylarıyla birlikte kaldırır. */
  markDay: (id: string, day: string, done: boolean) => void;
  /** Günün detaylarını kaydeder ve günü yapıldı sayar. */
  saveDetails: (id: string, day: string, details: Details) => void;
};

const HabitsContext = createContext<HabitsValue | null>(null);

export function useHabits(): HabitsValue {
  const value = useContext(HabitsContext);
  if (!value) throw new Error('useHabits, HabitsProvider içinde kullanılmalı');
  return value;
}

/** Veriler yüklenene kadar sayfalar yerine yükleniyor/hata ekranını gösterir. */
export function HabitsProvider({ children }: PropsWithChildren) {
  const today = useToday();
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [hiddenParts, setHiddenParts] = useState<CardPart[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  // Diskte zaten bulunan liste; yalnızca ondan farklı olan değişiklikler yazılır.
  const persisted = useRef<Habit[] | null>(null);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const theme = isDark ? darkTheme : lightTheme;

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [storedHabits, storedMode, storedParts] = await Promise.all([
        loadHabits(),
        loadThemeMode(),
        // Görünüm ayarı okunamazsa alışkanlıklar yine de açılsın.
        loadHiddenParts().catch(() => []),
      ]);
      persisted.current = storedHabits;
      setHabits(storedHabits);
      setThemeMode(storedMode);
      setHiddenParts(storedParts);
      setStatus('ready');
    } catch {
      // Okunamayan verinin üzerine boş liste yazmamak için burada duruyoruz.
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (status !== 'ready' || persisted.current === habits) return;
    persisted.current = habits;
    saveHabits(habits).catch(() =>
      Alert.alert('Kaydedilemedi', 'Son değişiklik telefona kaydedilemedi. Lütfen tekrar dene.'),
    );
  }, [habits, status]);

  if (status !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        {status === 'loading' ? (
          <ActivityIndicator color={theme.muted} />
        ) : (
          <>
            <Text style={[styles.title, { color: theme.text }]}>Veriler okunamadı</Text>
            <Text style={[styles.text, { color: theme.muted }]}>
              Kayıtların silinmedi. Tekrar denemek için aşağıya dokun.
            </Text>
            <Pressable
              onPress={load}
              accessibilityRole="button"
              style={[styles.retry, { backgroundColor: theme.accent }]}
            >
              <Text style={[styles.retryText, { color: theme.onAccent }]}>Tekrar dene</Text>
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
    change: (habit: Habit) => { amount: number; details?: Details } | null,
  ) =>
    setHabits((current) =>
      current.map((habit) => {
        if (habit.id !== id) return habit;
        const done = { ...habit.done };
        const details = { ...habit.details };
        delete done[day];
        delete details[day];
        const record = change(habit);
        if (record) {
          done[day] = record.amount;
          if (record.details) details[day] = record.details;
        }
        return { ...habit, done, details };
      }),
    );

  const value: HabitsValue = {
    habits: habits.filter((habit) => !habit.deletedOn),
    allHabits: habits,
    today,
    theme,
    themeMode,
    cycleTheme: () => {
      const next = NEXT_THEME[themeMode];
      setThemeMode(next);
      saveThemeMode(next).catch(() => {});
    },
    hiddenParts,
    setPartVisible: (part, visible) => {
      const others = hiddenParts.filter((item) => item !== part);
      const next = visible ? others : [...others, part];
      setHiddenParts(next);
      saveHiddenParts(next).catch(() => {});
    },
    addHabit: (draft) =>
      setHabits((current) => [
        ...current,
        {
          ...draft,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          createdOn: today,
          done: {},
        },
      ]),
    updateHabit: (id, draft) =>
      setHabits((current) =>
        current.map((habit) => (habit.id === id ? { ...habit, ...draft } : habit)),
      ),
    deleteHabit: (id) =>
      setHabits((current) =>
        current.flatMap((habit) => {
          if (habit.id !== id) return [habit];
          const deleted = { ...habit, deletedOn: today };
          // Aynı gün eklenip hiç yapılmadan silinenin saklanacak geçmişi yoktur.
          return hasHistory(deleted, today) ? [deleted] : [];
        }),
      ),
    setHidden: (id, hidden) =>
      setHabits((current) =>
        current.map((habit) => (habit.id === id ? { ...habit, hidden } : habit)),
      ),
    markDay: (id, day, done) =>
      changeDay(id, day, (habit) => (done ? { amount: habit.skipAmount ? 1 : 0 } : null)),
    saveDetails: (id, day, details) =>
      changeDay(id, day, (habit) => {
        const template = getTemplate(details.template);
        const amount = getTotal(template, details.values);
        if (Object.keys(details.values).length === 0) {
          // Detaylar gelmeden önce girilmiş bir toplam, boş kaydetmekle kaybolmasın.
          const keepsOld = template.fixedUnit && !habit.details?.[day];
          return { amount: keepsOld ? (habit.done[day] ?? 0) : 0 };
        }
        return template.id === 'amount' ? { amount } : { amount, details };
      }),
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
