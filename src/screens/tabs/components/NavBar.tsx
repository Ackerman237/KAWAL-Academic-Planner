import React, { useEffect, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { BookOpen, Calendar, House, SquareCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useNavBar } from '../../../components/ui/useNavBar.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import type { TutorialTargetId } from '../../../domain/tutorial.ts';
import { createStyles } from './navBar.styles.ts';

interface TabItem {
  icon: LucideIcon;
  activeSize: number;
  target: TutorialTargetId;
}

const TABS: Record<string, TabItem> = {
  index: { icon: House, activeSize: 20, target: 'tab-home' },
  calendar: { icon: Calendar, activeSize: 20, target: 'tab-agenda' },
  tasks: { icon: SquareCheck, activeSize: 22, target: 'tab-tasks' },
  courses: { icon: BookOpen, activeSize: 22, target: 'tab-courses' },
};

// Ketebalan garis ikon di Figma 1.75px; lucide menghitungnya pada bidang 24.
const iconStroke = (size: number) => (1.75 * 24) / size;

function TabButton({ item, label, active, onPress }: {
  item: TabItem;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const ref = useTutorialTarget<View>(item.target);
  const Icon = item.icon;
  const size = active ? item.activeSize : 22;
  return (
    <Pressable
      ref={ref}
      collapsable={false}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={active ? styles.activeTab : styles.idleTab}
    >
      <Icon
        size={size}
        strokeWidth={iconStroke(size)}
        color={active ? theme.kawal.colors.onPrimary : theme.kawal.colors.textMuted}
      />
      {active && (
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

// Bagian dari props tab bar yang dipakai di sini. Tipe asli dari React Navigation terbaca `any`
// lewat expo-router di proyek ini, jadi ditulis sendiri.
export interface NavBarProps {
  state: { index: number; routes: { key: string; name: string; params?: object }[] };
  descriptors: Record<string, { options: { title?: string } } | undefined>;
  navigation: {
    emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
}

export function NavBar({ state, descriptors, navigation, hidden }: NavBarProps & { hidden?: boolean }) {
  const styles = useThemedStyles(createStyles);
  const { bottom } = useNavBar();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const current = state.routes[state.index]?.name;
  if (hidden || keyboardOpen || !current || !TABS[current]) return null;

  return (
    <View style={[styles.wrap, { bottom }]} pointerEvents="box-none">
      <View style={styles.pill} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const item = TABS[route.name];
          if (!item) return null;
          const active = state.index === index;
          return (
            <TabButton
              key={route.key}
              item={item}
              label={descriptors[route.key]?.options.title ?? route.name}
              active={active}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
            />
          );
        })}
      </View>
    </View>
  );
}
