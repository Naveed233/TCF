import { Link, Tabs } from 'expo-router';
import { Pressable, useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookOpen, ChartLineUp, ChatsCircle, GearSix, House, type IconComponent, PenNib } from '@/components/icons';
import { Logo } from '@/components/logo';
import { colors, font, lineHeight, skillColors, TOUCH, weight, WIDE_BREAKPOINT } from '@/lib/theme';

function tabIcon(Icon: IconComponent) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Icon size={24} color={typeof color === 'string' ? color : colors.muted} duotone={focused} />;
  }
  return TabIcon;
}

/** Each tab wears its skill's line colour when active (Home and Progress stay navy). */
function tab(title: string, Icon: IconComponent, tint: string, soft: string, wide: boolean, label?: string) {
  return {
    title,
    tabBarLabel: label ?? title,
    tabBarIcon: tabIcon(Icon),
    tabBarActiveTintColor: tint,
    tabBarActiveBackgroundColor: wide ? soft : undefined,
  };
}

function SettingsButton() {
  return (
    <Link href="/settings" asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Settings"
        style={{ width: TOUCH, height: TOUCH, marginRight: 8, alignItems: 'center', justifyContent: 'center' }}
      >
        <GearSix size={22} color={colors.muted} />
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
        tabBarInactiveTintColor: colors.muted,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarLabelPosition: wide ? 'below-icon' : undefined,
        tabBarStyle: { backgroundColor: colors.card, borderColor: colors.border, ...(wide ? null : bottomBar) },
            tabBarLabelStyle: { fontSize: font.caption, lineHeight: lineHeight.caption, ...weight.heading },
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: font.large, ...weight.heading, color: colors.heading },
        headerRight: () => <SettingsButton />,
      }}
    >
      <Tabs.Screen name="index" options={{ ...tab('Home', House, colors.primary, colors.primarySoft, wide), headerTitle: () => <Logo /> }} />
      <Tabs.Screen name="speaking" options={tab('Speaking', ChatsCircle, skillColors.EO.text, skillColors.EO.soft, wide)} />
      <Tabs.Screen name="writing" options={tab('Writing', PenNib, skillColors.EE.text, skillColors.EE.soft, wide)} />
      <Tabs.Screen
        name="practice"
        options={tab('Reading & Listening', BookOpen, skillColors.CE.text, skillColors.CE.soft, wide, 'Read/Listen')}
      />
      <Tabs.Screen name="progress" options={tab('Progress', ChartLineUp, colors.primary, colors.primarySoft, wide)} />
    </Tabs>
  );
}
