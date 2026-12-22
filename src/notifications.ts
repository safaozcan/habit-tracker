import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { t, type Language } from './i18n';
import { planReminders } from './reminders';
import type { Habit } from './storage';

const CHANNEL = 'reminders';
/** iOS bir uygulamanın en fazla 64 bekleyen bildirimini tutar. */
const LIMIT = 60;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const isAllowed = ({ granted, ios }: Notifications.NotificationPermissionsStatus) =>
  granted || ios?.status === IosAuthorizationStatus.PROVISIONAL;

/** Kanal yoksa oluşturur; varsa adı etkin dile göre günceller (sonradan yalnızca ad ve açıklama değişir). */
async function updateChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: t('reminder.channel'),
    importance: AndroidImportance.DEFAULT,
  });
}

/** Gerekirse bildirim izni ister. */
export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  // Android 13'te izin penceresi ancak bir kanal oluşturulunca açılır.
  await updateChannel();
  if (isAllowed(await Notifications.getPermissionsAsync())) return true;
  return isAllowed(await Notifications.requestPermissionsAsync());
}

/** Telefonda bekleyen bildirimleri alışkanlıkların son hâline göre düzenler. */
async function syncReminders(habits: Habit[]): Promise<void> {
  // Kanal güncellenemese de hatırlatıcılar kurulmaya devam eder.
  await updateChannel().catch(() => {});
  const planned = new Map(
    planReminders(habits, new Date(), LIMIT).map((reminder) => [reminder.id, reminder]),
  );
  const scheduled = (await Notifications.getAllScheduledNotificationsAsync()).map(
    ({ identifier }) => identifier,
  );
  // Önce iptal edilir; yenileriyle birlikte sınır aşılmasın.
  for (const id of scheduled) {
    if (!planned.has(id)) await Notifications.cancelScheduledNotificationAsync(id);
  }
  const missing = [...planned.values()].filter(({ id }) => !scheduled.includes(id));
  if (missing.length === 0 || !isAllowed(await Notifications.getPermissionsAsync())) return;
  for (const { id, date, title, body } of missing) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title, body, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL,
      },
    });
  }
}

// Düzenlemeler sırayla yapılır; beklerken gelenlerden yalnızca sonuncusu uygulanır.
let next: Habit[] | null = null;
let running = false;

async function requestSync(habits: Habit[]): Promise<void> {
  next = habits;
  if (running) return;
  running = true;
  while (next) {
    const current: Habit[] = next;
    next = null;
    // Bildirim kurulamazsa uygulama yine çalışsın; sonraki değişiklikte yeniden denenir.
    await syncReminders(current).catch(() => {});
  }
  running = false;
}

/** Hatırlatıcıları kayıtlar değiştikçe ve uygulama öne geldikçe günceller. habits: hazır değilse null */
export function useReminders(habits: Habit[] | null, language: Language) {
  useEffect(() => {
    if (!habits || Platform.OS === 'web') return;
    requestSync(habits);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') requestSync(habits);
    });
    return () => subscription.remove();
  }, [habits, language]);
}
