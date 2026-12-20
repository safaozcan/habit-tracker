import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHabits } from '../../HabitsContext';

export default function TabLayout() {
  const { theme } = useHabits();
  const insets = useSafeAreaInsets();
  const onToday = usePathname() === '/';
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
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
          title: 'Bugün',
          tabBarAccessibilityLabel: onToday ? 'Alışkanlık ekle' : 'Bugün',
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
          title: 'Özet',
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
          title: 'Ayarlar',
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
