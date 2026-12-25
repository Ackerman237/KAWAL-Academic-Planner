import React, { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppKayoPeek } from '../../../components/ui/kawal/AppKayo.tsx';
import type { OnboardingDraft } from '../../../domain/onboarding.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useSplashDone } from '../../../features/splash/SplashGate.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { Wordmark } from '../../splash/components/Wordmark.tsx';
import { useHeroBox } from '../heroBox.ts';
import { createStyles } from '../onboarding.styles.ts';

const FOLD_MS = 460;

interface OnboardingHeroProps {
  open: boolean;
  /** Keadaan terakhir sebelum `open` berubah; jadi titik mulai gerakannya. */
  settled: boolean;
  kind: OnboardingDraft['kind'];
  /** Dipanggil saat kepala selesai menciut atau terbuka. */
  onSettled: (open: boolean) => void;
}

/** Kepala hijau langkah 1; menciut jadi judul kecil saat lanjut, dan terbuka lagi saat kembali. */
export function OnboardingHero({ open, settled, kind, onSettled }: OnboardingHeroProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, onboarding, story } = useTheme().theme.kawal;
  const insets = useSafeAreaInsets();
  const box = useHeroBox();
  const motion = useMotion();
  const revealed = useSplashDone();
  // Muncul lebih lambat bila tirai pembuka masih naik.
  const [delay] = useState(revealed ? onboarding.hero.kayoDelay : onboarding.hero.kayoAfterSplash);
  const [fold] = useState(() => new Animated.Value(settled ? 1 : 0));

  useEffect(() => {
    const animation = Animated.timing(fold, {
      toValue: open ? 1 : 0,
      duration: motion.ms(FOLD_MS),
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (!finished) return;
      // Samakan nilai JS dengan posisi akhir native sebelum digambar ulang.
      fold.setValue(open ? 1 : 0);
      onSettled(open);
    });
    return () => animation.stop();
  }, [open, fold, motion, onSettled]);

  const range = (closed: number, opened: number) => fold.interpolate({ inputRange: [0, 1], outputRange: [closed, opened] });
  const light = fold.interpolate({ inputRange: [0.3, 0.45], outputRange: [0, 1], extrapolate: 'clamp' });
  const dark = fold.interpolate({ inputRange: [0.3, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  const smallWordY = insets.top + onboarding.wordmarkCenterY;

  return (
    <View style={styles.heroLayer} pointerEvents="none">
      <Animated.View style={[styles.hero, { height: box.height, transform: [{ translateY: range(-box.height, 0) }] }]}>
        <AppKayoPeek
          width={box.kayoWidth}
          cut={onboarding.hero.kayoCut}
          change="hop"
          visible={open && revealed}
          delay={delay}
          centered
          mood={kind ? 'happy' : 'calm'}
          item={kind === 'school' ? 'cap' : kind === 'college' ? 'toga' : 'none'}
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.heroWord,
          {
            top: box.wordY - onboarding.hero.wordWidth / 2,
            height: onboarding.hero.wordWidth,
            transform: [
              { translateY: range(smallWordY - box.wordY, 0) },
              { scale: range(onboarding.wordmarkWidth / box.wordWidth, 1) },
            ],
          },
        ]}
      >
        <Animated.View style={{ opacity: light }}>
          <Wordmark width={box.wordWidth} color={story.line} />
        </Animated.View>
        <Animated.View style={[styles.heroWordTop, { opacity: dark }]}>
          <Wordmark width={box.wordWidth} color={colors.primary} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
