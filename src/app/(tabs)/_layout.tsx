import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHabits } from '../../HabitsContext';
import { useT } from '../../i18n';

export default function TabLayout() {
  const { theme } = useHabits();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const onToday = usePathname() === '/';
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Sayfa, dokunulan sekmenin yönünden hafifçe kayarak gelir.
        animation: reduced ? 'none' : 'shift',
        sceneStyle: { backgroundColor: theme.background },
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.subtle,
          height: 60 + insets.bottom,
        },
        tabBarShowLabel: false,
        // Yazı olmayınca simge dikeyde ortalansın; varsayılan dar alan "+" dairesini kırpar.
        tabBarIconStyle: { flex: 1, width: 48 },
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        // Bugün açıkken düğme "+" olur; dokunuşu sayfanın kendisi dinler (index.tsx).
        options={{
          title: t('tabs.today'),
          tabBarAccessibilityLabel: onToday ? t('tabs.addHabit') : t('tabs.today'),
          tabBarIcon: ({ focused }) =>
            focused ? (
              <View style={[styles.add, { backgroundColor: theme.accent }]}>
                <View style={[styles.bar, { backgroundColor: theme.onAccent }]} />
                <View style={[styles.bar, styles.upright, { backgroundColor: theme.onAccent }]} />
              </View>
            ) : (
              <Ionicons name="checkmark-circle-outline" size={28} color={theme.muted} />
            ),
        }}
      />
      <Tabs.Screen
        name="ozet"
        options={{
          title: t('tabs.summary'),
          tabBarAccessibilityLabel: t('tabs.summary'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'bar-chart' : 'bar-chart-outline'}
              size={28}
              color={focused ? theme.text : theme.muted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ayarlar"
        options={{
          title: t('tabs.settings'),
          tabBarAccessibilityLabel: t('tabs.settings'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={28}
              color={focused ? theme.text : theme.muted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  add: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', width: 18, height: 3, borderRadius: 1.5 },
  upright: { transform: [{ rotate: '90deg' }] },
});
