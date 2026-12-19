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

import { hasHistory } from './stats';
import {
  loadHabits,
  loadThemeMode,
  saveHabits,
  saveThemeMode,
  type Habit,
  type HabitDraft,
  type ThemeMode,
} from './storage';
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
  addHabit: (draft: HabitDraft) => void;
  updateHabit: (id: string, draft: HabitDraft) => void;
  /** Takibi bitirir; geçmiş kayıtlar özetler için saklanır. */
  deleteHabit: (id: string) => void;
  /** Silinmiş bir alışkanlığı özetlerde gizler ya da yeniden gösterir. */
  setHidden: (id: string, hidden: boolean) => void;
  /** Miktarı kaydeder; null verilirse o günün işaretini kaldırır. */
  markDay: (id: string, day: string, amount: number | null) => void;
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
  const [habits, setHabits] = useState<Habit[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  // Diskte zaten bulunan liste; yalnızca ondan farklı olan değişiklikler yazılır.
  const persisted = useRef<Habit[] | null>(null);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const theme = isDark ? darkTheme : lightTheme;

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [storedHabits, storedMode] = await Promise.all([loadHabits(), loadThemeMode()]);
      persisted.current = storedHabits;
      setHabits(storedHabits);
      setThemeMode(storedMode);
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
    markDay: (id, day, amount) =>
      setHabits((current) =>
        current.map((habit) => {
          if (habit.id !== id) return habit;
          const done = { ...habit.done };
          if (amount === null) delete done[day];
          else done[day] = amount;
          return { ...habit, done };
        }),
      ),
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
