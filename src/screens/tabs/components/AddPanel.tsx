import React from 'react';
import { Animated, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';
import {
  CalendarClock,
  ChevronRight,
  FilePen,
  Lock,
  SquareCheck,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useNavBar } from '../../../components/ui/useNavBar.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import { createStyles } from './addPanel.styles.ts';

export type AddAction = 'task' | 'schedule' | 'exam' | 'personal';

const ROWS: { action: AddAction; icon: LucideIcon; needsCourse: boolean }[] = [
  { action: 'task', icon: SquareCheck, needsCourse: true },
  { action: 'schedule', icon: CalendarClock, needsCourse: true },
  { action: 'exam', icon: FilePen, needsCourse: true },
  { action: 'personal', icon: User, needsCourse: false },
];

interface AddPanelProps {
  anim: Animated.Value;
  open: boolean;
  hasCourses: boolean;
  onSelect: (action: AddAction) => void;
}

export function AddPanel({ anim, open, hasCourses, onSelect }: AddPanelProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { bottom } = useNavBar();
  const cardRef = useTutorialTarget<View>('add-menu');
  const { colors, nav } = theme.kawal;

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <Animated.View
      pointerEvents={open ? 'box-none' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[styles.layer, { opacity: anim, transform: [{ scale }, { translateY }] }]}
    >
      <View ref={cardRef} collapsable={false} style={[styles.card, { bottom: bottom + nav.panelLift }]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">{t('tabs.addTitle')}</Text>
        </View>

        {ROWS.map(({ action, icon: Icon, needsCourse }) => {
          const locked = needsCourse && !hasCourses;
          return (
            <Pressable
              key={action}
              onPress={() => onSelect(action)}
              accessibilityRole="button"
              accessibilityLabel={t(locked ? `tabs.${action}LockedLabel` : `tabs.${action}Label`)}
              style={[styles.row, locked && styles.rowLocked]}
            >
              <View style={styles.iconTile}>
                <Icon size={22} strokeWidth={2} color={colors.primary} />
              </View>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, locked && styles.rowTitleLocked]}>{t(`tabs.${action}`)}</Text>
                <Text style={styles.rowSubtitle}>{t(`tabs.${action}Sub`)}</Text>
              </View>
              {locked && <Lock size={16} strokeWidth={2.2} color={colors.textMuted} />}
              {!hasCourses && !needsCourse && <ChevronRight size={18} strokeWidth={2.2} color={colors.textMuted} />}
            </Pressable>
          );
        })}

        {!hasCourses && (
          <View style={styles.hint}>
            <Text style={styles.hintText}>{t('tabs.unlockHint')}</Text>
          </View>
        )}
      </View>

      <Svg
        width={nav.tail.width}
        height={nav.tail.height}
        viewBox="0 0 56 46"
        style={[styles.tail, { bottom: bottom + nav.tail.lift }]}
        pointerEvents="none"
      >
        <Path d="M2 30.5 L53.5 2 C53.5 17.5 42.5 31.2 22 44 Z" fill={colors.surface} />
        <Path d="M2 30.5 L22 44 C42.5 31.2 53.5 17.5 53.5 2" stroke={colors.line} strokeWidth={1} fill="none" />
      </Svg>
    </Animated.View>
  );
}
