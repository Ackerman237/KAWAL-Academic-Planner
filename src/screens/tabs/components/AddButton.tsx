import React from 'react';
import { Animated, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useNavBar } from '../../../components/ui/useNavBar.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import { createStyles } from './addButton.styles.ts';

interface AddButtonProps {
  anim: Animated.Value;
  open: boolean;
  disabled: boolean;
  onPress: () => void;
}

export function AddButton({ anim, open, disabled, onPress }: AddButtonProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { placement, fabBottom } = useNavBar();
  const merged = placement === 'CENTER';
  const { merged: size } = theme.kawal.nav;
  const ref = useTutorialTarget<View>('fab');
  const rotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });

  return (
    <View style={[styles.wrap, styles[placement], { bottom: fabBottom }]} pointerEvents={disabled ? 'none' : 'box-none'}>
      <View ref={ref} collapsable={false} style={[styles.button, merged && styles.buttonMerged]}>
        <Pressable
          onPress={onPress}
          style={styles.hit}
          accessibilityRole="button"
          accessibilityLabel={t(open ? 'tabs.closeAddMenu' : 'tabs.addMenuLabel')}
          accessibilityState={{ expanded: open }}
        >
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Plus
              size={merged ? size.fabIcon : 26}
              strokeWidth={merged ? size.fabStroke : 1.85}
              color={theme.kawal.colors.onPrimary}
            />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}
