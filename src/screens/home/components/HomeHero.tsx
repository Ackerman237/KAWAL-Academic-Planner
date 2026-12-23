import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, User } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import { createStyles } from '../home.styles.ts';

interface HomeHeroProps {
  greeting: string;
  date: string;
  hasUpdate: boolean;
  onSearch: () => void;
  onProfile: () => void;
}

export function HomeHero({ greeting, date, hasUpdate, onSearch, onProfile }: HomeHeroProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const actionsRef = useTutorialTarget<View>('home-actions');
  const { colors, home, space } = theme.kawal;

  return (
    <View style={[styles.hero, { paddingTop: Math.max(home.heroTop, insets.top + space.s16) }]}>
      <View style={styles.greetingBlock}>
        <Text style={styles.greeting} numberOfLines={1}>{greeting}</Text>
        <Text style={styles.date}>{date}</Text>
      </View>
      <View ref={actionsRef} collapsable={false} style={styles.heroActions}>
        <Pressable
          onPress={onSearch}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel={t('home.searchLabel')}
        >
          <Search size={20} strokeWidth={2.1} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={onProfile}
          style={styles.avatar}
          accessibilityRole="button"
          accessibilityLabel={t('home.settingsLabel')}
        >
          <User size={20} strokeWidth={2.1} color={colors.onPrimary} />
          {hasUpdate && <View style={styles.updateDot} />}
        </Pressable>
      </View>
    </View>
  );
}
