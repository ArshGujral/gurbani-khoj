import { NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari';
import { NotoSansGurmukhi_400Regular, NotoSansGurmukhi_700Bold } from '@expo-google-fonts/noto-sans-gurmukhi';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { LogoMark } from '@/components/logo-mark';
import { Message, Screen, Txt } from '@/components/ui';
import { useSchemeName, useTheme } from '@/hooks/use-theme';
import { hideWebSplash } from '@/lib/web-splash';
import { AppDataProvider } from '@/providers/app-data';

SplashScreen.preventAutoHideAsync();

/** While Gurbani opens: the logo plays its intro, then breathes until the app is ready. */
function StartupScreen({ error }: { error?: string }) {
  const theme = useTheme();
  useEffect(() => {
    // an error must be seen, so the website's splash steps aside for it
    if (error) hideWebSplash();
  }, [error]);
  return (
    <Screen>
      {error ? (
        <Message isError title="Could not open Gurbani" detail={error} />
      ) : (
        <View style={startup.center} role="status" aria-label="Opening Gurbani Khoj">
          <LogoMark width={168} isAnimated />
          <Txt style={startup.word}>
            Gurbani <Txt style={startup.word} color={theme.accentText}>Khoj</Txt>
          </Txt>
        </View>
      )}
    </Screen>
  );
}

const startup = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingBottom: 48 },
  word: { fontSize: 30, fontWeight: '300', letterSpacing: -0.5 },
});

/**
 * On the website the page behind the app takes the theme's background, so the phone's status bar and
 * the strip under the tab bar match the app instead of showing a white band. (Safari takes its top and
 * bottom bar colour from the page background.)
 */
function usePageBackground(color: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [color]);
}

function ThemedStack() {
  const scheme = useSchemeName();
  const palette = useTheme();
  usePageBackground(palette.background);
  useEffect(hideWebSplash, []);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: { ...base.colors, primary: palette.accent, background: palette.background, card: palette.background, text: palette.text, border: palette.border },
  };
  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerTintColor: palette.accent, headerTitleStyle: { color: palette.text, fontWeight: '400' }, headerShadowVisible: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Gurbani Khoj' }} />
        <Stack.Screen name="shabad/[source]/[id]" options={{ title: 'Shabad' }} />
        <Stack.Screen name="ang/[source]/[ang]" options={{ title: 'Ang' }} />
        <Stack.Screen name="gutka/[id]" options={{ title: 'Bani' }} />
        <Stack.Screen name="kosh/index" options={{ title: 'Gurbani Kosh' }} />
        <Stack.Screen name="kosh/[id]" options={{ title: 'Meaning' }} />
        <Stack.Screen name="browse/[source]" options={{ title: 'Browse' }} />
        <Stack.Screen name="browse/label" options={{ title: 'Shabads' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="calendar" options={{ title: 'Jantri' }} />
        <Stack.Screen name="radio" options={{ title: 'Live Kirtan' }} />
        <Stack.Screen name="credits" options={{ title: 'Credits' }} />
        <Stack.Screen name="hukumnama" options={{ title: 'Hukumnama' }} />
        <Stack.Screen name="sehaj-paath/index" options={{ title: 'Sehaj Paath' }} />
        <Stack.Screen name="sehaj-paath/[id]" options={{ title: 'Sehaj Paath' }} />
        <Stack.Screen name="pothi/index" options={{ title: 'Compiled Hymns' }} />
        <Stack.Screen name="pothi/[id]" options={{ title: 'Compiled Bani' }} />
        <Stack.Screen name="pothi/add" options={{ title: 'Add to Compiled Hymns' }} />
        <Stack.Screen name="local-audio" options={{ title: 'Local Audio Files' }} />
        <Stack.Screen name="help" options={{ title: 'Help' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoSansGurmukhi_400Regular,
    NotoSansGurmukhi_700Bold,
    NotoSansDevanagari_400Regular,
  });
  const isReady = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  return (
    <AppDataProvider fallback={(error) => <StartupScreen error={error} />}>
      <ThemedStack />
    </AppDataProvider>
  );
}
