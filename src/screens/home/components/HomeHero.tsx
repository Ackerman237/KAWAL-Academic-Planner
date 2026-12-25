import React, { useEffect, useRef } from 'react';
import { Animated as NativeAnimated, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { KAWAL_FLAME, KAWAL_FRAME } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useTutorialTarget } from '../../../features/tutorial/tutorialTargets.ts';
import { heroHeight, heroPush, useHeroDropping } from '../../../features/splash/heroDrop.ts';
import { splitHighlight } from '../../../domain/homeGreeting.ts';
import { AppAvatar } from '../../../components/ui/kawal/AppAvatar.tsx';
import { useMotion } from '../../../features/device/useMotion.ts';
import { AppFlameIcon } from '../../../components/ui/kawal/AppFlame.tsx';
import { FLAME_BORN_DAY, flameLook, type FlameView } from '../../../domain/flame.ts';
import { AppAvatarFrame, useFrameReach } from '../../../components/ui/kawal/AppAvatarFrame.tsx';
import { useHeaderTop } from '../../../components/ui/kawal/useHeaderTop.ts';
import type { Profile } from '../../../domain/profile.ts';
import { createStyles } from '../home.styles.ts';
import { HeroRow } from './HeroRow.tsx';

interface HomeHeroProps {
  /** Kalimat sambutan; bagian di antara *bintang* diwarnai sorot. */
  greeting: string;
  /** Sapaan menurut jam, misalnya "Selamat malam, Abdul". */
  salute: string;
  date: string;
  chips: string[];
  flame: FlameView;
  profile: Profile;
  hasUpdate: boolean;
  onFlame: () => void;
  onSearch: () => void;
  onProfile: () => void;
}

export function HomeHero({ greeting, salute, date, chips, flame, profile, hasUpdate, onFlame, onSearch, onProfile }: HomeHeroProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { t } = useTranslation();
  const headerTop = useHeaderTop();
  const motion = useMotion();
  const dropping = useHeroDropping();
  // Baris sapaan dipasang ulang sesudah turun; kalimat yang sama tidak boleh memudar masuk lagi.
  const shownGreeting = useRef('');
  useEffect(() => {
    shownGreeting.current = greeting;
  }, [greeting]);
  const avatarRef = useTutorialTarget<View>('home-avatar');
  const { alarm, hero, size } = theme.kawal;
  // Bingkai lebar menggeser foto ke kiri: tepi kanannya tetap sejajar kartu di bawah, dan tombol cari ikut memberi jalan.
  const reach = useFrameReach(size.touch, true);

  return (
    <View
      style={[styles.hero, { paddingTop: headerTop }]}
      onLayout={(e) => {
        heroHeight.value = e.nativeEvent.layout.height;
      }}
    >
      {/* Tepi bawah kartu hijau melendut sebentar tiap baris sapaan mendarat. */}
      {dropping && <NativeAnimated.View style={[styles.heroLip, { transform: [{ translateY: heroPush }] }]} />}
      <HeroRow order={2} style={styles.heroTopRow}>
        <View style={styles.heroIntro}>
          <Text style={styles.salute} numberOfLines={1}>{salute}</Text>
          <Text style={styles.date} numberOfLines={1}>{date}</Text>
        </View>
        <View style={styles.heroActions}>
          <Pressable
            onPress={onSearch}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={t('home.searchLabel')}
          >
            <Search size={20} strokeWidth={2.1} color={alarm.screen.text} />
          </Pressable>
          <View style={{ marginLeft: reach.left, marginRight: reach.right }}>
          <AppAvatarFrame size={size.touch} compact>
          <Pressable
            ref={avatarRef}
            collapsable={false}
            onPress={onProfile}
            hitSlop={KAWAL_FRAME.compact.hitSlop}
            style={styles.avatar}
            accessibilityRole="button"
            accessibilityLabel={t('home.profileLabel')}
          >
            <AppAvatar profile={profile} size={size.touch} color={hero.bg} />
            {hasUpdate && <View style={styles.updateDot} />}
          </Pressable>
          </AppAvatarFrame>
          </View>
        </View>
      </HeroRow>
      <HeroRow order={1}>
        {/* Kunci baru = kalimat baru, jadi muncul dengan pudar halus. */}
        <Animated.View key={greeting} entering={motion.enabled && shownGreeting.current !== greeting ? FadeIn : undefined}>
          <Text style={styles.greeting} numberOfLines={3} accessibilityRole="header">
            {splitHighlight(greeting).map((part, i) => (
              <Text key={i} style={part.highlight ? styles.greetingHighlight : undefined}>{part.text}</Text>
            ))}
          </Text>
        </Animated.View>
      </HeroRow>
      <HeroRow order={0} style={styles.heroChips}>
        <Pressable
          onPress={onFlame}
          hitSlop={KAWAL_FLAME.chipHitSlop}
          style={[styles.heroChip, styles.heroFlame]}
          accessibilityRole="button"
          accessibilityLabel={t('flame.chipA11y', { count: flame.count })}
        >
          <AppFlameIcon tone={flame.lit ? flameLook(flame.count, flame.level).tone : 'off'} height={flame.lit && flame.count < FLAME_BORN_DAY ? KAWAL_FLAME.chipSpark : KAWAL_FLAME.chipIcon} />
          <Text style={styles.heroChipText}>{flame.count}</Text>
        </Pressable>
        {chips.map((chip) => (
          <View key={chip} style={styles.heroChip}>
            <Text style={styles.heroChipText}>{chip}</Text>
          </View>
        ))}
      </HeroRow>
    </View>
  );
}
