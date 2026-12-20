import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { HabitsProvider, useHabits } from '../HabitsContext';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <HabitsProvider>
        <RootStack />
      </HabitsProvider>
    </GestureHandlerRootView>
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

const styles = StyleSheet.create({ root: { flex: 1 } });
