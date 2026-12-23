import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { readBackup, type Backup } from './backup';
import { pickBackupFile, shareBackupFile } from './backupFile';
import { formatDate } from './dates';
import { useHabits } from './HabitsContext';
import { useT } from './i18n';
import { requestReminderPermission } from './notifications';

/** Ayarlar'daki yedek alma ve geri yükleme satırları */
export function BackupSection() {
  const { t, tp } = useT();
  const { theme, today, allHabits, getBackup, restoreBackup } = useHabits();
  // Pencere açıkken ikinci dokunuş yeni bir pencere açmasın.
  const [busy, setBusy] = useState(false);

  const options = { userInterfaceStyle: theme.dark ? 'dark' : 'light' } as const;
  const tell = (title: string, message: string) =>
    Alert.alert(title, message, [{ text: t('backup.ok') }], options);

  const run = async (task: () => Promise<void>, failed: () => void) => {
    setBusy(true);
    await task().catch(failed);
    setBusy(false);
  };

  const save = () =>
    run(
      () => shareBackupFile(t('backup.fileName', { date: today }), getBackup(), t('backup.save')),
      () => tell(t('backup.saveFailedTitle'), t('backup.saveFailedMessage')),
    );

  const failedToRestore = () => tell(t('backup.restoreFailedTitle'), t('backup.restoreFailedMessage'));

  const restore = (backup: Backup) =>
    run(async () => {
      // Yeni telefonda izin henüz istenmemiştir; hatırlatıcılar kurulmadan önce sorulur.
      const hasReminders = backup.habits.some((habit) => habit.reminder && !habit.deletedOn);
      const allowed =
        !hasReminders || Platform.OS === 'web' || (await requestReminderPermission().catch(() => false));
      await restoreBackup(backup);
      tell(t('backup.doneTitle'), t(allowed ? 'backup.doneMessage' : 'backup.doneNoReminders'));
    }, failedToRestore);

  const choose = () =>
    run(async () => {
      const text = await pickBackupFile();
      if (text === null) return;
      const result = readBackup(text);
      if (!result.ok) {
        const message = result.reason === 'newer' ? 'backup.newerMessage' : 'backup.invalidMessage';
        tell(t('backup.restoreFailedTitle'), t(message));
        return;
      }
      const { backup } = result;
      Alert.alert(
        t('backup.confirmTitle'),
        // Yeni telefonda yerine geçilecek bir kayıt yoktur.
        t(allHabits.length > 0 ? 'backup.confirmMessage' : 'backup.confirmFirstMessage', {
          date: formatDate(backup.createdOn),
          backup: tp('backup.count', backup.habits.length),
          current: tp('backup.count', allHabits.length),
        }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('backup.confirm'), style: 'destructive', onPress: () => restore(backup) },
        ],
        options,
      );
    }, failedToRestore);

  const rows = [
    { icon: 'download-outline', name: t('backup.save'), note: t('backup.saveNote'), onPress: save },
    { icon: 'refresh-outline', name: t('backup.restore'), note: t('backup.restoreNote'), onPress: choose },
  ] as const;

  return (
    <>
      <Text style={[styles.label, { color: theme.muted }]}>{t('backup.title')}</Text>
      <View style={[styles.panel, { backgroundColor: theme.card }]}>
        {rows.map(({ icon, name, note, onPress }) => (
          <Pressable
            key={icon}
            onPress={onPress}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityHint={note}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Ionicons name={icon} size={22} color={theme.text} />
            <View style={styles.texts}>
              <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.muted} />
          </Pressable>
        ))}
      </View>
      <Text style={[styles.note, styles.footnote, { color: theme.muted }]}>{t('backup.note')}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 8, marginLeft: 4 },
  panel: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
  footnote: { marginTop: 8, marginLeft: 4 },
});
