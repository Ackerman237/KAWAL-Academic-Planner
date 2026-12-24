import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import { heroHeight } from '../../../features/splash/heroDrop.ts';
import { splitHighlight } from '../../../domain/homeGreeting.ts';
import { AppAvatar } from '../../../components/ui/kawal/AppAvatar.tsx';
import type { Profile } from '../../../domain/profile.ts';
import { createStyles } from '../home.styles.ts';
import { HeroRow } from './HeroRow.tsx';

interface HomeHeroProps {
  /** Kalimat sambutan; bagian di antara *bintang* diwarnai sorot. */
  greeting: string;
  date: string;
  chips: string[];
  profile: Profile;
  hasUpdate: boolean;
  onSearch: () => void;
  onProfile: () => void;
}

export function HomeHero({ greeting, date, chips, profile, hasUpdate, onSearch, onProfile }: HomeHeroProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const avatarRef = useTutorialTarget<View>('home-avatar');
  const { alarm, home, size, space } = theme.kawal;

  return (
    <View
      style={[styles.hero, { paddingTop: Math.max(home.heroTop, insets.top + space.s12) }]}
      onLayout={(e) => {
        heroHeight.value = e.nativeEvent.layout.height;
      }}
    >
      <HeroRow order={2} style={styles.heroTopRow}>
        <Text style={styles.date} numberOfLines={1}>{date}</Text>
        <View style={styles.heroActions}>
          <Pressable
            onPress={onSearch}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={t('home.searchLabel')}
          >
            <Search size={20} strokeWidth={2.1} color={alarm.screen.text} />
          </Pressable>
          <Pressable
            ref={avatarRef}
            collapsable={false}
            onPress={onProfile}
            style={styles.avatar}
            accessibilityRole="button"
            accessibilityLabel={t('home.profileLabel')}
          >
            <AppAvatar profile={profile} size={size.touch} color={alarm.screen.bg} />
            {hasUpdate && <View style={styles.updateDot} />}
          </Pressable>
        </View>
      </HeroRow>
      <HeroRow order={1}>
        <Text style={styles.greeting} numberOfLines={3} accessibilityRole="header">
          {splitHighlight(greeting).map((part, i) => (
            <Text key={i} style={part.highlight ? styles.greetingHighlight : undefined}>{part.text}</Text>
          ))}
        </Text>
      </HeroRow>
      <HeroRow order={0} style={styles.heroChips}>
        {chips.map((chip) => (
          <View key={chip} style={styles.heroChip}>
            <Text style={styles.heroChipText}>{chip}</Text>
          </View>
        ))}
      </HeroRow>
    </View>
  );
}
