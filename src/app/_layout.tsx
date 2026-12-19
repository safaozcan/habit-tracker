import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { HabitsProvider, useHabits } from '../HabitsContext';

export default function RootLayout() {
  return (
    <HabitsProvider>
      <RootStack />
    </HabitsProvider>
  );
}

function RootStack() {
  const { theme } = useHabits();
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}
      />
    </>
  );
}
