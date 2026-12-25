import React from 'react';
import { Animated, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  FilePen,
  FlaskConical,
  Lock,
  SquareCheck,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useNavBar } from '../../../components/ui/useNavBar.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import { PanelTail } from './PanelTail.tsx';
import { createStyles } from './addPanel.styles.ts';

export const ADD_ACTIONS = ['task', 'schedule', 'practicum', 'exam', 'personal'] as const;
export type AddAction = (typeof ADD_ACTIONS)[number];

const ROWS: { action: Exclude<AddAction, 'schedule'>; icon: LucideIcon; needsCourse: boolean }[] = [
  { action: 'task', icon: SquareCheck, needsCourse: true },
  { action: 'practicum', icon: FlaskConical, needsCourse: true },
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
  const { placement, panelBottom, tailBottom } = useNavBar();
  const cardRef = useTutorialTarget<View>('add-menu');
  const { colors } = theme.kawal;

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <Animated.View
      pointerEvents={open ? 'box-none' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[styles.layer, { opacity: anim, transform: [{ scale }, { translateY }] }]}
    >
      <View style={[styles.place, styles[placement], { bottom: panelBottom }]} pointerEvents="box-none">
        <View ref={cardRef} collapsable={false} style={styles.card}>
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
      </View>

      <View style={[styles.place, styles[`tail${placement}`], { bottom: tailBottom }]} pointerEvents="none">
        <PanelTail placement={placement} />
      </View>
    </Animated.View>
  );
}
