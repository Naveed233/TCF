import { Link, Tabs } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { colors } from '@/lib/theme';

function TabIcon({ symbol, focused }: { symbol: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{symbol}</Text>;
}

function SettingsButton() {
  return (
    <Link href="/settings" asChild>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" style={{ paddingHorizontal: 16 }}>
        <Text style={{ fontSize: 20 }}>⚙️</Text>
      </Pressable>
    </Link>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerRight: () => <SettingsButton />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ focused }) => <TabIcon symbol="🏠" focused={focused} /> }} />
      <Tabs.Screen name="speaking" options={{ title: 'Speaking', tabBarIcon: ({ focused }) => <TabIcon symbol="🗣️" focused={focused} /> }} />
      <Tabs.Screen name="writing" options={{ title: 'Writing', tabBarIcon: ({ focused }) => <TabIcon symbol="✍️" focused={focused} /> }} />
      <Tabs.Screen name="practice" options={{ title: 'Reading & Listening', tabBarLabel: 'Read/Listen', tabBarIcon: ({ focused }) => <TabIcon symbol="📖" focused={focused} /> }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: ({ focused }) => <TabIcon symbol="📈" focused={focused} /> }} />
    </Tabs>
  );
}
