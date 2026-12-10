import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { StoreProvider, useStore } from '@/lib/store';
import { colors, font, weight } from '@/lib/theme';

function Navigator() {
  const { ready } = useStore();
  if (!ready) {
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
        headerTitleStyle: { fontSize: font.body, fontWeight: weight.semibold },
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
