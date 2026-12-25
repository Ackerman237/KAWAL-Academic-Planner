import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppAvatar } from '../../components/ui/kawal/AppAvatar.tsx';
import { AppAvatarFrame } from '../../components/ui/kawal/AppAvatarFrame.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../components/ui/kawal/AppDialog.tsx';
import { AppTopBar } from '../../components/ui/kawal/AppTopBar.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KAWAL_FRAME } from '../../theme/tokens.ts';
import { getProfile } from '../../data/repositories/profileRepo.ts';
import {
  getFrameStats,
  getRing,
  getSelectedFrame,
  getUnlockedFrames,
  graduate,
  selectFrame,
  selectRing,
} from '../../data/repositories/avatarFrameRepo.ts';
import { FRAME_RULES, RING_IDS, frameProgress, visibleFrames, type FrameId } from '../../domain/avatarFrame.ts';
import { FRAME_ART, fitFrame, ringSwatchSvg } from '../../theme/frameArt.ts';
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
  const [unlocked, setUnlocked] = useState(getUnlockedFrames);
  const [askGraduate, setAskGraduate] = useState(false);
  const [frame, setFrame] = useState(getSelectedFrame);
  const [ring, setRing] = useState(getRing);

  const ownRing = FRAME_ART[frame].ownRing === true;

  const avatar = (size: number) => (
    <View style={[styles.avatar, { width: size, height: size }]}>
      <AppAvatar profile={profile} size={size} color={colors.onPrimary} />
    </View>
  );

  /** Satu bingkai utuh di tengah kotak yang ukurannya sama untuk semua. */
  const showcase = (id: FrameId, { box, photo: maxPhoto }: { box: number; photo: number }) => {
    const { photo, left, top } = fitFrame(id, ring, box, maxPhoto);
    return (
      <View style={{ width: box, height: box }}>
        <View style={[styles.placed, { left, top }]}>
          <AppAvatarFrame size={photo} frame={id}>{avatar(photo)}</AppAvatarFrame>
        </View>
      </View>
    );
  };
  const shapes = visibleFrames(profile.stage, unlocked);

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('frames.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel={t('settings.back')} />

        <View style={styles.hero}>
          {showcase(frame, KAWAL_FRAME.preview)}
        </View>

        <Text style={styles.section}>{t('frames.ringTitle')}</Text>
        {ownRing && <Text style={styles.ringNote}>{t('frames.ownRing')}</Text>}
        <View style={[styles.rings, ownRing && styles.locked]} pointerEvents={ownRing ? 'none' : 'auto'}>
          {RING_IDS.map((id) => (
            <View key={id} style={styles.ringCell}>
              <Pressable
                onPress={() => {
                  selectRing(id);
                  setRing(id);
                }}
                style={[styles.swatchOuter, ring === id && styles.swatchSelected]}
                accessibilityRole="radio"
                disabled={ownRing}
                accessibilityState={{ checked: ring === id, disabled: ownRing }}
                accessibilityLabel={t(`frames.ring.${id}`)}
              >
                {id === 'none' ? (
                  <View style={styles.swatchNone}>
                    <Text style={styles.swatchNoneText}>/</Text>
                  </View>
                ) : (
                  <SvgXml xml={ringSwatchSvg(id)} width={KAWAL_FRAME.swatch} height={KAWAL_FRAME.swatch} />
                )}
              </Pressable>
            </View>
          ))}
        </View>

        <Text style={styles.section}>{t('frames.shapeTitle')}</Text>
        <Text style={styles.ringNote}>{t('frames.countNote')}</Text>
        <View style={styles.grid}>
          {shapes.map((id, i) => {
            const open = unlocked.includes(id);
            const { stat, goal } = FRAME_RULES[id];
            // Kelulusan tidak bisa dihitung aplikasi, jadi kartunya bertanya.
            const asks = !open && stat === 'graduated';
            return (
              <Pressable
                key={id}
                disabled={!open && !asks}
                onPress={() => {
                  if (asks) {
                    setAskGraduate(true);
                    return;
                  }
                  selectFrame(id);
                  setFrame(id);
                }}
                style={[styles.card, i === shapes.length - 1 && i % 2 === 0 && styles.cardAlone, frame === id && styles.cardSelected]}
                accessibilityRole="radio"
                accessibilityState={{ checked: frame === id, disabled: !open && !asks }}
                accessibilityLabel={`${t(`frames.name.${id}`)}, ${open || stat === null ? t('frames.open') : t(`frames.rule.${stat}`, { goal })}`}
              >
                <View style={!open && styles.locked}>
                  {showcase(id, KAWAL_FRAME.thumb)}
                </View>
                <Text style={styles.name}>{t(`frames.name.${id}`)}</Text>
                <View style={styles.status}>
                  <Text style={styles.hint}>
                    {open || stat === null ? t('frames.open') : t(`frames.rule.${stat}`, { goal })}
                  </Text>
                  {asks && <Text style={styles.progress}>{t('frames.graduated')}</Text>}
                  {!open && !asks && stat !== null && (
                    <Text style={styles.progress}>
                      {t(`frames.progress.${stat}`, { current: frameProgress(id, stats), goal })}
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </FadeScrollView>

      <AppDialog
        visible={askGraduate}
        onClose={() => setAskGraduate(false)}
        closeLabel={t('frames.notYet')}
        title={t('frames.graduateTitle')}
        message={t('frames.graduateBody')}
      >
        <AppButton
          title={t('frames.graduated')}
          size="md"
          onPress={() => {
            graduate();
            setUnlocked(getUnlockedFrames());
            setFrame('toga');
            setAskGraduate(false);
          }}
        />
        <AppButton title={t('frames.notYet')} variant="secondary" size="md" onPress={() => setAskGraduate(false)} />
      </AppDialog>
    </SafeAreaView>
  );
}
