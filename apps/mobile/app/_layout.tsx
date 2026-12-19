import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Font from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NotoSansBengali_400Regular,
  NotoSansBengali_700Bold,
} from '@expo-google-fonts/noto-sans-bengali';
import '../src/i18n';
import i18n from '../src/i18n';
import { useSettingsStore } from '../src/state/settingsStore';
import { ensureAuth } from '../src/services/supabase';
import { useProfileStore } from '../src/state/profileStore';
import { colors } from '../src/theme/colors';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const language = useSettingsStore((state) => state.language);

  useEffect(() => {
    void i18n.changeLanguage(language);
  }, [language]);

  useEffect(() => {
    void ensureAuth()
      .then(() => useProfileStore.getState().refreshProfile())
      .catch((error: unknown) => {
        useProfileStore.getState().setError(
          error instanceof Error ? error.message : String(error),
        );
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await Font.loadAsync({
          NotoSansBengali_400Regular,
          NotoSansBengali_700Bold,
        });
      } catch (e) {
        console.warn('Font load failed, falling back to system fonts', e);
      } finally {
        if (!cancelled) {
          setReady(true);
          await SplashScreen.hideAsync();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bgDeep },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="home" />
        <Stack.Screen name="game/index" />
        <Stack.Screen name="online/index" />
        <Stack.Screen name="online/create" />
        <Stack.Screen name="online/join" />
        <Stack.Screen name="online/lobby" />
        <Stack.Screen name="online/game" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="quick-match" />
        <Stack.Screen name="practice" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="rules" />
        <Stack.Screen name="tutorial/intro" />
      </Stack>
    </SafeAreaProvider>
  );
}
