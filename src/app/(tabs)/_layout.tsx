import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHabits } from '../../HabitsContext';

export default function TabLayout() {
  const { theme } = useHabits();
  const insets = useSafeAreaInsets();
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
        tabBarLabelStyle: { fontSize: 11, lineHeight: 14 },
        tabBarActiveTintColor: theme.text,
        tabBarInactiveTintColor: theme.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Bugün',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={24}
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
              size={24}
              color={focused ? theme.text : theme.muted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
