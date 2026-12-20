import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHabits } from '../../HabitsContext';

export default function TabLayout() {
  const { theme } = useHabits();
  const insets = useSafeAreaInsets();
  const onToday = usePathname() !== '/ozet';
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
        // Yazı olmayınca simge dikeyde ortalansın.
        tabBarIconStyle: { flex: 1 },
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
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'add-circle' : 'checkmark-circle-outline'}
              size={focused ? 44 : 28}
              color={focused ? theme.text : theme.muted}
            />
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
    </Tabs>
  );
}
