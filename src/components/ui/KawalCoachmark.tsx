import React, { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { Badge } from './Badge.tsx';
import { Button } from './Button.tsx';

export interface CoachmarkTarget {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface KawalCoachmarkProps {
  stepLabel: string;
  index: number;
  total: number;
  title: string;
  body: string;
  skipLabel: string;
  /** Kosong = langkah "tekan elemen": tombol Lanjut disembunyikan. */
  nextLabel?: string;
  placement: 'top' | 'bottom';
  /** Posisi panah terhadap lebar layar (0..1); kosong = ikut lubang, atau tanpa panah. */
  arrowX: number | null;
  /** Elemen asli yang disorot (hasil ukur, koordinat relatif terhadap overlay). */
  target?: CoachmarkTarget;
  /** true = sasaran bisa ditekan langsung; false = hanya disorot. */
  interactive?: boolean;
  /** false = tanpa latar gelap, hanya penahan sentuhan (saat menu sudah punya latar sendiri). */
  dimmed?: boolean;
  /** Tinggi area overlay (induk). */
  containerHeight: number;
  onNext?: () => void;
  onSkip: () => void;
}

const ARROW = 16;
const CARD_MAX_WIDTH = 420;
const CARD_MARGIN = 16;
const CARD_GAP = 22;
const DEFAULT_BOTTOM = THEME.spacing.bottomNavHeight + 16;

/**
 * Kartu tutorial (coachmark) Neo-Brutalist: latar redup, kartu putih berbingkai,
 * penanda langkah, titik progres, tombol Lewati/Lanjut, dan panah ke elemen yang dijelaskan.
 * Bila ada `target`, latar gelap dibuat dari empat bidang di sekeliling elemen itu sehingga
 * (pada `interactive`) elemen aslinya bisa ditekan langsung oleh pengguna.
 * Mengacu Stitch "Beranda (Mode Tutorial)".
 */
export const KawalCoachmark: React.FC<KawalCoachmarkProps> = ({
  stepLabel,
  index,
  total,
  title,
  body,
  skipLabel,
  nextLabel,
  placement,
  arrowX,
  target,
  interactive = false,
  dimmed = true,
  containerHeight,
  onNext,
  onSkip,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Tombol Kembali = Lewati, agar tutorial tidak menahan pengguna.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onSkip();
      return true;
    });
    return () => sub.remove();
  }, [onSkip]);

  const cardWidth = Math.min(CARD_MAX_WIDTH, width - CARD_MARGIN * 2);
  const pointerX = target ? (target.x + target.width / 2) / width : arrowX;
  // Kartu bergeser mengikuti elemen yang ditunjuk (seperti tooltip) agar panah selalu tepat di atasnya.
  const idealLeft = pointerX === null ? (width - cardWidth) / 2 : pointerX * width - cardWidth / 2;
  const cardLeft = Math.min(Math.max(idealLeft, CARD_MARGIN), width - CARD_MARGIN - cardWidth);
  const arrowLeft =
    pointerX === null
      ? 0
      : Math.min(Math.max(pointerX * width - cardLeft - ARROW / 2, 16), cardWidth - 16 - ARROW);
  const isTop = placement === 'top';

  const dim = dimmed ? styles.dim : null;
  const blockers = target
    ? [
        { top: 0, left: 0, right: 0, height: target.y },
        { top: target.y + target.height, left: 0, right: 0, bottom: 0 },
        { top: target.y, left: 0, width: target.x, height: target.height },
        { top: target.y, left: target.x + target.width, right: 0, height: target.height },
        // Sasaran yang hanya disorot (bukan untuk ditekan) tetap menelan sentuhan
        ...(interactive
          ? []
          : [{ top: target.y, left: target.x, width: target.width, height: target.height }]),
      ]
    : [StyleSheet.absoluteFillObject];

  // Kartu bertengger di dekat sasaran (bukan menutupinya): di atasnya, atau di bawahnya.
  const bottomOffset = target ? containerHeight - target.y + CARD_GAP : DEFAULT_BOTTOM;
  const topOffset = target ? target.y + target.height + CARD_GAP : insets.top + 72;

  return (
    <>
      {/* Penahan sentuhan: menelan tekanan di luar lubang agar layar di bawah tidak ikut bergerak */}
      {blockers.map((pos, i) => (
        <Pressable
          key={i}
          style={[styles.blocker, dim, pos, { zIndex: dimmed ? 53 : 54 }]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ))}

      {target && (
        <View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              left: target.x,
              top: target.y,
              width: target.width,
              height: target.height,
              borderRadius:
                Math.abs(target.width - target.height) < 2
                  ? THEME.shapes.radius.pill
                  : THEME.shapes.radius.card,
            },
          ]}
        />
      )}

      <View
        pointerEvents="box-none"
        style={[
          styles.holder,
          isTop ? { top: topOffset } : { bottom: bottomOffset },
        ]}
      >
        <View style={[styles.card, { width: cardWidth, marginLeft: cardLeft }]}>
          <View style={styles.topRow}>
            <Badge label={stepLabel} variant="yellow" size="sm" />
            <View style={styles.dots}>
              {Array.from({ length: total }, (_, i) => (
                <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
              ))}
            </View>
          </View>

          <View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.body}>{body}</Text>
          </View>

          <View style={styles.actions}>
            <Button title={skipLabel} variant="secondary" size="sm" onPress={onSkip} />
            {nextLabel && onNext && (
              <Button
                title={nextLabel}
                variant="primary"
                size="sm"
                onPress={onNext}
                rightIcon={<ArrowRight size={16} color={THEME.colors.ink} strokeWidth={2.5} />}
              />
            )}
          </View>

          {pointerX !== null && (
            <View
              style={[styles.arrow, isTop ? styles.arrowTop : styles.arrowBottom, { left: arrowLeft - THEME.shapes.border.width }]}
            />
          )}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  blocker: {
    position: 'absolute',
  },
  dim: {
    backgroundColor: THEME.overlay.ink(0.6),
  },
  ring: {
    position: 'absolute',
    borderWidth: THEME.shapes.border.width,
    borderStyle: 'dashed',
    borderColor: THEME.colors.primary,
    zIndex: 54,
  },
  holder: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'flex-start',
    zIndex: 55,
  },
  card: {
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: THEME.spacing.lg,
    gap: THEME.spacing.md,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
    boxShadow: THEME.shadows.button.boxShadow,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: THEME.shapes.radius.pill,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.trackSoft,
  },
  dotActive: {
    backgroundColor: THEME.colors.primary,
  },
  title: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: THEME.typography.sizes.titleMd.fontSize,
    lineHeight: THEME.typography.sizes.titleMd.lineHeight,
    fontWeight: '700',
    color: THEME.colors.ink,
    marginBottom: THEME.spacing.xs,
  },
  body: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: THEME.typography.sizes.bodyMd.fontSize,
    lineHeight: THEME.typography.sizes.bodyMd.lineHeight,
    color: THEME.colors.muted,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: THEME.spacing.xs,
  },
  arrow: {
    position: 'absolute',
    width: ARROW,
    height: ARROW,
    backgroundColor: THEME.colors.surfacePure,
    borderColor: THEME.colors.line,
    transform: [{ rotate: '45deg' }],
  },
  arrowBottom: {
    bottom: -(ARROW / 2 + 1),
    borderRightWidth: THEME.shapes.border.width,
    borderBottomWidth: THEME.shapes.border.width,
  },
  arrowTop: {
    top: -(ARROW / 2 + 1),
    borderLeftWidth: THEME.shapes.border.width,
    borderTopWidth: THEME.shapes.border.width,
  },
});
