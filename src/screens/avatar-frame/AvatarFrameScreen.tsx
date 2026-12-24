import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppAvatar } from '../../components/ui/kawal/AppAvatar.tsx';
import { AppAvatarFrame } from '../../components/ui/kawal/AppAvatarFrame.tsx';
import { AppTopBar } from '../../components/ui/kawal/AppTopBar.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KAWAL_FRAME } from '../../theme/tokens.ts';
import { getProfile } from '../../data/repositories/profileRepo.ts';
import {
  getFrameStats,
  getRing,
  getSelectedFrame,
  getUnlockedFrames,
  selectFrame,
  selectRing,
} from '../../data/repositories/avatarFrameRepo.ts';
import { FRAME_IDS, FRAME_RULES, RING_IDS, frameProgress } from '../../domain/avatarFrame.ts';
import { localTodayStr } from '../../domain/time.ts';
import { createStyles } from './avatarFrame.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** Pilih warna cincin dan bentuk bingkai foto; bentuk terbuka lewat pencapaian. */
export default function AvatarFrameScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const [profile] = useState(getProfile);
  const [stats] = useState(() => getFrameStats(localTodayStr(Date.now())));
  const [unlocked] = useState(getUnlockedFrames);
  const [frame, setFrame] = useState(getSelectedFrame);
  const [ring, setRing] = useState(getRing);

  const avatar = (size: number) => (
    <View style={[styles.avatar, { width: size, height: size }]}>
      <AppAvatar profile={profile} size={size} color={colors.onPrimary} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('frames.title')} onBack={() => router.back()} backLabel={t('settings.back')} />

        <View style={styles.hero}>
          <AppAvatarFrame size={KAWAL_FRAME.preview}>{avatar(KAWAL_FRAME.preview)}</AppAvatarFrame>
        </View>

        <Text style={styles.section}>{t('frames.ringTitle')}</Text>
        <View style={styles.rings}>
          {RING_IDS.map((id) => (
            <Pressable
              key={id}
              onPress={() => {
                selectRing(id);
                setRing(id);
              }}
              style={[styles.swatchOuter, ring === id && styles.swatchSelected]}
              accessibilityRole="radio"
              accessibilityState={{ checked: ring === id }}
              accessibilityLabel={t(`frames.ring.${id}`)}
            >
              <View style={[styles.swatch, id !== 'none' && { backgroundColor: KAWAL_FRAME.ring[id] }]}>
                {id === 'none' && <Text style={styles.swatchNone}>/</Text>}
              </View>
            </Pressable>
          ))}
        </View>

        <Text style={styles.section}>{t('frames.shapeTitle')}</Text>
        <View style={styles.grid}>
          {FRAME_IDS.map((id) => {
            const open = unlocked.includes(id);
            const { stat, goal } = FRAME_RULES[id];
            return (
              <Pressable
                key={id}
                disabled={!open}
                onPress={() => {
                  selectFrame(id);
                  setFrame(id);
                }}
                style={[styles.card, frame === id && styles.cardSelected]}
                accessibilityRole="radio"
                accessibilityState={{ checked: frame === id, disabled: !open }}
                accessibilityLabel={t(`frames.name.${id}`)}
              >
                <View style={!open && styles.locked}>
                  <AppAvatarFrame size={KAWAL_FRAME.thumb} frame={id}>{avatar(KAWAL_FRAME.thumb)}</AppAvatarFrame>
                </View>
                <Text style={styles.name}>{t(`frames.name.${id}`)}</Text>
                <Text style={styles.hint}>
                  {open || stat === null ? t('frames.open') : t(`frames.rule.${stat}`, { goal })}
                </Text>
                {!open && stat !== null && (
                  <Text style={styles.progress}>
                    {t(`frames.progress.${stat}`, { current: frameProgress(id, stats), goal })}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </FadeScrollView>
    </SafeAreaView>
  );
}
