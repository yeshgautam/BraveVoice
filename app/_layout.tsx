import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { FredokaOne_400Regular } from '@expo-google-fonts/fredoka-one';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { PatrickHand_400Regular } from '@expo-google-fonts/patrick-hand';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { AppState, LogBox } from 'react-native';

// Harmless iOS notice for dashed borders in some game art; keep it off the kids' screen.
LogBox.ignoreLogs(['Unsupported dashed / dotted border style', 'may be overwritten by a layout animation']);
import 'react-native-reanimated';

import { MicDebugOverlay } from '@/components/app/mic-debug-overlay';
import { LaunchLoadingScreen } from '@/components/onboarding/launch-screen';
import { CheckInProvider } from '@/contexts/check-in-context';
import { DiagnosticProvider } from '@/contexts/diagnostic-context';
import { FluencyRatingProvider } from '@/contexts/fluency-rating-context';
import { HomeworkProvider } from '@/contexts/homework-context';
import { MicCalibrationProvider } from '@/contexts/mic-calibration-context';
import { OnboardingProvider } from '@/contexts/onboarding-context';
import { ProgressProvider } from '@/contexts/progress-context';
import { RewardsProvider } from '@/contexts/rewards-context';
import { FavoritesProvider } from '@/contexts/favorites-context';
import { SettingsProvider } from '@/contexts/settings-context';
import { GameSettingsProvider } from '@/contexts/game-settings-context';
import { StrategyProvider } from '@/contexts/strategy-context';
import { TabThemeProvider } from '@/contexts/tab-theme-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { seedSampleIfEmpty } from '@/lib/accounts/seed';
import { preloadFinVoice } from '@/lib/fin-voice';
import { startMonitoring, syncIfPossible } from '@/lib/session-sync/sync-service';

export const unstable_settings = {
  anchor: 'onboarding',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  // Entrance loading screen shown over the app right after the native splash; it stays at
  // least ~2.4s and then fades into onboarding (see LaunchLoadingScreen).
  const [launching, setLaunching] = useState(true);
  const [fontsLoaded] = useFonts({
    FredokaOne_400Regular,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    LuckiestGuy_400Regular,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
    // UI design styles (Settings → Appearance → UI design)
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PatrickHand_400Regular,
    SpaceGrotesk_700Bold,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  useEffect(() => {
    // Seed the sample therapist + parent + student (once) so the whole flow is testable on-device.
    seedSampleIfEmpty();
    // Start WiFi monitoring for background session sync. Homework is fetched by
    // HomeworkProvider on launch.
    startMonitoring();
    syncIfPossible();
    // Load every Fin voice clip up front so lines start instantly.
    preloadFinVoice();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncIfPossible();
    });
    return () => subscription.remove();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SettingsProvider>
        <FavoritesProvider>
          <OnboardingProvider>
            <ProgressProvider>
              <RewardsProvider>
                <HomeworkProvider>
                  <TabThemeProvider>
                    <StrategyProvider>
                      <GameSettingsProvider>
                      <FluencyRatingProvider>
                        <CheckInProvider>
                          <DiagnosticProvider>
                            <MicCalibrationProvider>
                              <Stack>
                                <Stack.Screen name="index" options={{ headerShown: false }} />
                                <Stack.Screen name="onboarding" options={{ headerShown: false }} />
                                <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
                                <Stack.Screen name="parent" options={{ headerShown: false, animation: 'fade' }} />
                                <Stack.Screen name="therapist" options={{ headerShown: false, animation: 'fade' }} />
                                <Stack.Screen
                                  name="game-setup/[id]"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                                <Stack.Screen
                                  name="play/[id]"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                                <Stack.Screen
                                  name="practice-session"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                                <Stack.Screen
                                  name="archives"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                                <Stack.Screen
                                  name="pins"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                                <Stack.Screen
                                  name="strategy-coach"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                                <Stack.Screen
                                  name="chat/[code]"
                                  options={{ headerShown: false, animation: 'fade_from_bottom' }}
                                />
                              </Stack>
                              {launching ? <LaunchLoadingScreen onDone={() => setLaunching(false)} /> : null}
                              <MicDebugOverlay />
                            </MicCalibrationProvider>
                          </DiagnosticProvider>
                        </CheckInProvider>
                      </FluencyRatingProvider>
                      </GameSettingsProvider>
                    </StrategyProvider>
                  </TabThemeProvider>
                </HomeworkProvider>
              </RewardsProvider>
            </ProgressProvider>
          </OnboardingProvider>
        </FavoritesProvider>
      </SettingsProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
