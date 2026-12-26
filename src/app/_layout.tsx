import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { HabitsProvider, useHabits } from '../HabitsContext';
import { Opening } from '../Opening';
import { Setup } from '../Setup';

// Açılış resmi, aynı görünümdeki animasyon ekrana gelince kapanır (Opening).
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, setLoaded] = useState(false);
  const [opening, setOpening] = useState(true);
  const handleLoaded = useCallback(() => setLoaded(true), []);
  const handleOpened = useCallback(() => setOpening(false), []);
  return (
    <GestureHandlerRootView style={styles.root}>
      <HabitsProvider onLoaded={handleLoaded}>
        <Pages opening={opening} />
      </HabitsProvider>
      {opening && <Opening ready={loaded} onDone={handleOpened} />}
    </GestureHandlerRootView>
  );
}

function Pages({ opening }: { opening: boolean }) {
  const { theme, showSetup } = useHabits();
  return (
    <>
      <StatusBar style={opening || theme.dark ? 'light' : 'dark'} />
      {showSetup ? (
        <Setup />
      ) : (
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
