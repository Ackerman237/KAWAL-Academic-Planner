import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SvgXml } from 'react-native-svg';
import { AppAvatar } from '../../../components/ui/kawal/AppAvatar.tsx';
import { AppAvatarFrame } from '../../../components/ui/kawal/AppAvatarFrame.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import type { FrameId } from '../../../domain/avatarFrame.ts';
import type { Profile } from '../../../domain/profile.ts';
import { useMotion } from '../../../features/device/useMotion.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { CONFETTI_BOX, confettiSvg } from '../../../theme/frameArt.ts';
import { KAWAL_FRAME } from '../../../theme/tokens.ts';
import { createStyles } from './frameReward.styles.ts';

interface FrameRewardDialogProps {
  /** Bingkai yang baru terbuka; kosong berarti dialog tertutup. */
  frames: FrameId[];
  profile: Profile;
  onUse: (id: FrameId) => void;
  onSeeAll: () => void;
  onClose: () => void;
}

const { single, many, max, confetti } = KAWAL_FRAME.reward;

/** Perayaan kecil saat bingkai foto terbuka: fotonya sudah langsung memakai bingkai itu. */
export function FrameRewardDialog({ frames, profile, onUse, onSeeAll, onClose }: FrameRewardDialogProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const motion = useMotion();
  const pop = useRef(new Animated.Value(1)).current;
  // Isi terakhir dipertahankan selama animasi menutup supaya dialog tidak berkedip kosong.
  const shown = useRef(frames);
  if (frames.length > 0) shown.current = frames;
  const visible = frames.length > 0;

  // Animated bawaan: animasi masuk Reanimated di dalam Modal bisa menciutkan isinya.
  useEffect(() => {
    if (!visible || !motion.enabled) return;
    pop.setValue(0.6);
    const spring = Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true });
    spring.start();
    return () => {
      spring.stop();
      pop.setValue(1);
    };
  }, [visible, motion.enabled, pop]);

  const [first] = shown.current;
  if (!first) return null;
  const only = shown.current.length === 1;
  const size = only ? single : many;
  const name = t(`frames.name.${first}`);

  return (
    <AppDialog
      visible={visible}
      onClose={onClose}
      closeLabel={t('frames.later')}
      art={
        <Animated.View style={[styles.art, { gap: size, paddingVertical: size / 2, transform: [{ scale: pop }] }]}>
          {only && first === 'peek' && (
            <View pointerEvents="none" style={styles.confetti}>
              <SvgXml xml={confettiSvg()} width={confetti} height={(confetti * CONFETTI_BOX.h) / CONFETTI_BOX.w} />
            </View>
          )}
          {shown.current.slice(0, max).map((id) => (
            <AppAvatarFrame key={id} size={size} frame={id}>
              <View style={[styles.avatar, { width: size, height: size }]}>
                <AppAvatar profile={profile} size={size} color={colors.onPrimary} />
              </View>
            </AppAvatarFrame>
          ))}
        </Animated.View>
      }
      title={only ? t('frames.unlocked', { name }) : t('frames.unlockedMany', { count: shown.current.length })}
      message={only ? t(`frames.reward.${first}`) : t('frames.unlockedManyBody')}
    >
      <AppButton
        title={t(only ? 'frames.useNow' : 'frames.seeAll')}
        size="md"
        onPress={() => (only ? onUse(first) : onSeeAll())}
      />
      <AppButton title={t('frames.later')} variant="secondary" size="md" onPress={onClose} />
    </AppDialog>
  );
}
