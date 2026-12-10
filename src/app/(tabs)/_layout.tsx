import { Link, Tabs } from 'expo-router';
import { Pressable, useWindowDimensions, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COURSES, type CourseSkill } from '@core/index';

import { BookOpen, Books, ChatsCircle, GearSix, GraduationCap, HandsPraying, Headphones, House, Scroll, type IconComponent } from '@/components/icons';
import { Logo } from '@/components/logo';
import { activeProfile } from '@/lib/state';
import { useStore } from '@/lib/store';
import { colors, courseColors, font, lineHeight, TOUCH, weight, WIDE_BREAKPOINT } from '@/lib/theme';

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
  const { state } = useStore();
  const profile = activeProfile(state);
  const course = profile ? COURSES[profile.courseId] : null;
  const tint = profile ? courseColors[profile.courseId] : { text: colors.primary, soft: colors.primarySoft };
  // A tab shows only when the learner's course trains that skill.
  const shown = (skill: CourseSkill) => (course?.skills.includes(skill) ? {} : { href: null });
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
      <Tabs.Screen name="index" options={{ ...tab('Home', House, tint.text, tint.soft, wide), headerTitle: () => <Logo /> }} />
      <Tabs.Screen name="learn" options={{ ...tab('Learn', GraduationCap, tint.text, tint.soft, wide), ...shown('lessons') }} />
      <Tabs.Screen name="speak" options={{ ...tab('Speak', ChatsCircle, tint.text, tint.soft, wide), ...shown('speaking') }} />
      <Tabs.Screen name="listen" options={{ ...tab('Listen', Headphones, tint.text, tint.soft, wide), ...shown('listening') }} />
      <Tabs.Screen name="read" options={{ ...tab('Read', BookOpen, tint.text, tint.soft, wide), ...shown('reading') }} />
      <Tabs.Screen name="quran" options={{ ...tab('Quran', Books, tint.text, tint.soft, wide), ...shown('quran') }} />
      <Tabs.Screen name="duas" options={{ ...tab('Duas', HandsPraying, tint.text, tint.soft, wide), ...shown('duas') }} />
      <Tabs.Screen name="hadith" options={{ ...tab('Hadith', Scroll, tint.text, tint.soft, wide), ...shown('hadith') }} />
    </Tabs>
  );
}
