import { Link, Tabs } from 'expo-router';
import { BookOpen, ChartLine, House, MessagesSquare, PenLine, Settings, type LucideIcon } from 'lucide-react-native';
import { Pressable, useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, font, lineHeight, TOUCH, weight, WIDE_BREAKPOINT } from '@/lib/theme';

function tabIcon(Icon: LucideIcon) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Icon size={22} color={typeof color === 'string' ? color : colors.muted} strokeWidth={focused ? 2.25 : 1.75} />;
  }
  return TabIcon;
}

function SettingsButton() {
  return (
    <Link href="/settings" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Settings"
        style={{ width: TOUCH, height: TOUCH, marginRight: 8, alignItems: 'center', justifyContent: 'center' }}
      >
        <Settings size={22} color={colors.muted} strokeWidth={1.75} />
      </Pressable>
    </Link>
  );
}

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE_BREAKPOINT;
  const insets = useSafeAreaInsets();
  // Each tab item has 5 px padding top and bottom and a 28 px icon box; the label needs 16 px more (it was clipped at 48 px).
  const bottomBar = { height: 60 + insets.bottom, paddingTop: 0, paddingBottom: insets.bottom };
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'below-icon' : undefined,
        tabBarStyle: { backgroundColor: colors.card, borderColor: colors.border, ...(wide ? null : bottomBar) },
        tabBarLabelStyle: { fontSize: font.caption, lineHeight: lineHeight.caption, fontWeight: weight.semibold },
        tabBarActiveBackgroundColor: wide ? colors.primarySoft : undefined,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.body, fontWeight: weight.semibold },
        headerRight: () => <SettingsButton />,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen name="speaking" options={{ title: 'Speaking', tabBarIcon: tabIcon(MessagesSquare) }} />
      <Tabs.Screen name="writing" options={{ title: 'Writing', tabBarIcon: tabIcon(PenLine) }} />
      <Tabs.Screen name="practice" options={{ title: 'Reading & Listening', tabBarLabel: 'Read/Listen', tabBarIcon: tabIcon(BookOpen) }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: tabIcon(ChartLine) }} />
    </Tabs>
  );
}
