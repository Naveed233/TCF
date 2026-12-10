// Per-weight imports so only the five weights we use are bundled.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { StoreProvider, useStore } from '@/lib/store';
import { colors, font, weight } from '@/lib/theme';

function Navigator() {
  const { ready } = useStore();
  // Render with the system font if the brand fonts fail to load: the app must still work offline.
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  if (!ready || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.large, ...weight.heading, color: colors.heading },
        contentStyle: { backgroundColor: colors.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ title: 'Welcome', headerBackVisible: false }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="review" options={{ title: 'Review' }} />
      <Stack.Screen name="writing/[setId]" options={{ title: 'Writing' }} />
      <Stack.Screen name="writing/feedback/[id]" options={{ title: 'Writing feedback' }} />
      <Stack.Screen name="speaking/session/[id]" options={{ title: 'AI examiner' }} />
      <Stack.Screen name="speaking/solo/[promptId]" options={{ title: 'Speaking practice' }} />
      <Stack.Screen name="speaking/review/[id]" options={{ title: 'Speaking review' }} />
      <Stack.Screen name="practice/[section]" options={{ title: 'Practice' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Navigator />
    </StoreProvider>
  );
}
