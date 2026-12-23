import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { KAWAL_NAV, THEME, type AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { Badge } from './Badge.tsx';

export interface CoachmarkRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CoachmarkHighlight extends CoachmarkRect {
  radius: number;
}

export interface KawalCoachmarkProps {
  stepLabel: string;
  index: number;
  total: number;
  title: string;
  body: string;
  skipLabel: string;
  prevLabel: string;
  canPrev: boolean;
  onPrev: () => void;
  nextLabel?: string;
  placement: 'top' | 'bottom';
  target?: CoachmarkRect;
  highlight?: CoachmarkHighlight;
  interactive?: boolean;
  dimmed?: boolean;
  containerHeight: number;
  onNext?: () => void;
  onSkip: () => void;
}

const { arrow: ARROW, maxWidth: CARD_MAX_WIDTH, edgeMargin: EDGE, gap: GAP } = THEME.coachmark;
const FALLBACK_BOTTOM = KAWAL_NAV.bottomMargin + KAWAL_NAV.fab + 16;

export const KawalCoachmark: React.FC<KawalCoachmarkProps> = ({
  stepLabel,
  index,
  total,
  title,
  body,
  skipLabel,
  prevLabel,
  canPrev,
  onPrev,
  nextLabel,
  placement,
  target,
  highlight,
  interactive = false,
  dimmed = true,
  containerHeight,
  onNext,
  onSkip,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onSkip();
      return true;
    });
    return () => sub.remove();
  }, [onSkip]);

  const cardWidth = Math.min(CARD_MAX_WIDTH, width - EDGE * 2);
  const pointerPx = target ? target.x + target.width / 2 : null;
  const idealLeft = pointerPx === null ? (width - cardWidth) / 2 : pointerPx - cardWidth / 2;
  const cardLeft = Math.min(Math.max(idealLeft, EDGE), width - EDGE - cardWidth);
  const border = THEME.shapes.border.width;
  const arrowLeft =
    pointerPx === null
      ? 0
      : Math.min(Math.max(pointerPx - cardLeft - ARROW / 2, 14), cardWidth - 14 - ARROW) - border;
  const isTop = placement === 'top';

  const blockers = target
    ? [
        { top: 0, left: 0, right: 0, height: target.y },
        { top: target.y + target.height, left: 0, right: 0, bottom: 0 },
        { top: target.y, left: 0, width: target.x, height: target.height },
        { top: target.y, left: target.x + target.width, right: 0, height: target.height },
        ...(interactive
          ? []
          : [{ top: target.y, left: target.x, width: target.width, height: target.height }]),
      ]
    : [StyleSheet.absoluteFillObject];

  const bottomOffset = target ? containerHeight - target.y + GAP : FALLBACK_BOTTOM;
  const topOffset = target ? target.y + target.height + GAP : insets.top + 72;

  return (
    <>
      
      {blockers.map((pos, i) => (
        <Pressable
          key={i}
          style={[styles.blocker, pos, { zIndex: dimmed ? 53 : 54 }]}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ))}

      {dimmed && (
        <Svg
          pointerEvents="none"
          width={width}
          height={containerHeight}
          style={styles.scrimSvg}
        >
          <Path
            fillRule="evenodd"
            fill={THEME.overlay.ink(THEME.coachmark.scrim)}
            d={scrimPath(width, containerHeight, highlight)}
          />
        </Svg>
      )}
      <View
        pointerEvents="box-none"
        style={[styles.holder, isTop ? { top: topOffset } : { bottom: bottomOffset }]}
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
            <IconButton label={skipLabel} onPress={onSkip}>
              <X size={20} color={THEME.colors.ink} strokeWidth={2.5} />
            </IconButton>
            <View style={styles.arrows}>
              {canPrev && (
                <IconButton label={prevLabel} onPress={onPrev}>
                  <ArrowLeft size={20} color={THEME.colors.ink} strokeWidth={2.5} />
                </IconButton>
              )}
              {nextLabel && onNext && (
                <IconButton label={nextLabel} onPress={onNext} primary>
                  <ArrowRight size={20} color={THEME.colors.onPrimary} strokeWidth={2.5} />
                </IconButton>
              )}
            </View>
          </View>

          {pointerPx !== null && (
            <View
              style={[styles.arrow, isTop ? styles.arrowTop : styles.arrowBottom, { left: arrowLeft }]}
            />
          )}
        </View>
      </View>
    </>
  );
};

interface IconButtonProps {
  label: string;
  onPress: () => void;
  primary?: boolean;
  children: React.ReactNode;
}

const IconButton: React.FC<IconButtonProps> = ({ label, onPress, primary, children }) => {
  const styles = useThemedStyles(createStyles);
  return (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={[
      styles.iconButton,
      primary && styles.iconButtonPrimary,
    ]}
  >
    {children}
  </Pressable>
  );
};
function scrimPath(w: number, h: number, hl?: CoachmarkHighlight): string {
  const full = `M0 0H${w}V${h}H0Z`;
  if (!hl) return full;
  const r = Math.min(hl.radius, hl.width / 2, hl.height / 2);
  const { x, y, width: bw, height: bh } = hl;
  return (
    full +
    `M${x + r} ${y}H${x + bw - r}A${r} ${r} 0 0 1 ${x + bw} ${y + r}V${y + bh - r}` +
    `A${r} ${r} 0 0 1 ${x + bw - r} ${y + bh}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + bh - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}
const createStyles = (THEME: AppTheme) => StyleSheet.create({
  blocker: {
    position: 'absolute',
  },
  scrimSvg: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 53,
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
  arrows: {
    flexDirection: 'row',
    gap: THEME.spacing.sm,
  },
  iconButton: {
    width: 48,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.colors.surfacePure,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    boxShadow: THEME.shadows.button.boxShadow,
  },
  iconButtonPrimary: {
    backgroundColor: THEME.colors.primary,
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
