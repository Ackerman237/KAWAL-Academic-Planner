import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppTipBubble } from '../../components/ui/kawal/AppTipBubble.tsx';
import { tutorialRepo } from '../../data/repositories/tutorialRepo.ts';
import { isTipAllowed, nextTip, tipPosition, type Tip, type TipConditions, type TipScreen } from '../../domain/tips.ts';
import { placeCard } from '../../domain/tutorial.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { claimTip, hasTipQuota } from './tipSession.ts';
import { TIP_ICONS } from './tipIcons.ts';
import { createStyles } from './screenTips.styles.ts';
import { useMeasuredTarget } from './useMeasuredTarget.ts';

const SHOW_DELAY_MS = 900;
const NO_TARGETS = [] as const;

interface ScreenTipsProps {
  screen: TipScreen;
  conditions?: TipConditions;
  /** Ada lembar, dialog, atau pencarian yang terbuka: tipsnya ditunda. */
  paused?: boolean;
  /** Ruang di bawah yang dipakai navbar. */
  bottomClearance?: number;
}

/**
 * Tips kontekstual sebuah layar: satu per kunjungan, dua per sesi aplikasi, tidak bersamaan dengan
 * tur awal. Tidak menggelapkan atau menghalangi layar.
 */
export function ScreenTips({ screen, conditions = {}, paused = false, bottomClearance = 0 }: ScreenTipsProps) {
  const styles = useThemedStyles(createStyles);
  const { tour } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const originRef = useRef<View>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [height, setHeight] = useState<number>(tour.tip.height);
  const [area, setArea] = useState({ width: window.width, height: window.height });

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      setShown(false);
      return () => {
        setFocused(false);
        setTip(null);
      };
    }, [])
  );

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const candidate =
    focused && !shown && !paused && !keyboard && !tip
      ? nextTip(screen, tutorialRepo.hasSeenTip, conditions)
      : null;
  useEffect(() => {
    if (!candidate) return;
    const timer = setTimeout(() => {
      if (!tutorialRepo.hasSeenTutorial() || !hasTipQuota()) return;
      setTip(candidate);
      setShown(true);
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [candidate]);

  const finish = useCallback(() => {
    if (tip) tutorialRepo.markTipSeen(tip.id);
    setTip(null);
  }, [tip]);

  // Pengguna sudah melakukan yang diajarkan (mis. kalendernya sudah digeser).
  const obsolete = tip !== null && !paused && !isTipAllowed(tip, conditions);
  useEffect(() => {
    if (obsolete) finish();
  }, [obsolete, finish]);

  const measured = useMeasuredTarget(tip?.target ? tip.id : null, tip?.target ? [tip.target] : NO_TARGETS, originRef);
  const missing = measured !== null && measured.found === null;
  useEffect(() => {
    if (missing) setTip(null);
  }, [missing]);

  const rect = measured?.found?.rect;
  const ready = tip !== null && !keyboard && (!tip.target || rect !== undefined);
  // Jatah sesi terpakai hanya kalau gelembungnya benar-benar tampil.
  useEffect(() => {
    if (ready) claimTip(tip.id);
  }, [ready, tip]);

  const width = Math.min(tour.tip.width, area.width - tour.margin * 2);
  const place =
    rect &&
    placeCard({
      hole: rect,
      card: { width, height },
      screen: area,
      insets: { top: insets.top + tour.margin, bottom: insets.bottom + bottomClearance + tour.margin },
      gap: tour.tip.gap,
      margin: tour.margin,
      tailInset: tour.tip.radius,
    });

  return (
    <View
      ref={originRef}
      collapsable={false}
      pointerEvents="box-none"
      style={styles.layer}
      onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
    >
      {ready && (
        <>
          {tip.id === 'calendar-fold' && rect && (
            <View pointerEvents="none" style={[styles.handleArea, { top: rect.y + rect.height - tour.tip.handle.bottom }]}>
              <View style={styles.handlePulse}>
                <View style={styles.handle} />
              </View>
            </View>
          )}
          <AppTipBubble
            key={tip.id}
            icon={TIP_ICONS[tip.id]}
            title={t(`tips.${tip.id}.title`)}
            body={t(`tips.${tip.id}.body`)}
            doneLabel={t('actions.understood')}
            {...tipPosition(tip)}
            tail={place && { side: place.side === 'below' ? 'top' : 'bottom', x: place.tail }}
            onDone={finish}
            onHeight={setHeight}
            style={[
              styles.bubble,
              { width },
              place
                ? { left: place.left, top: place.top }
                : { left: (area.width - width) / 2, bottom: insets.bottom + bottomClearance + tour.tip.gap },
            ]}
          />
        </>
      )}
    </View>
  );
}
